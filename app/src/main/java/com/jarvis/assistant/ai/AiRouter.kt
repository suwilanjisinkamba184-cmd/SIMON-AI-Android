package com.jarvis.assistant.ai

import android.content.Context
import android.os.SystemClock
import com.jarvis.assistant.ModelProfile
import com.jarvis.assistant.Settings
import com.jarvis.assistant.memory.MemoryStore
import com.jarvis.assistant.runtime.EmbeddedRuntime
import com.jarvis.assistant.runtime.RuntimeConfig
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Online / offline / automatic routing between cloud providers and the local model, with a circuit breaker so a dead
 * provider is skipped instead of waited on, and with the bundled runtime started on demand.
 */
class AiRouter(
    private val context: Context,
    private val settings: Settings,
    private val memory: () -> MemoryStore?,
    private val runtime: EmbeddedRuntime? = null,
) : ModelGate {
    private val breaker = CircuitBreaker(SystemClock::elapsedRealtime)
    private val startingInBackground = AtomicBoolean(false)

    /** The model runtime that ships inside the app, represented as a provider profile. */
    private fun builtin(): ModelProfile? {
        val rt = runtime ?: return null
        if (!settings.embeddedRuntimeEnabled || !rt.isSupported()) return null
        return ModelProfile(
            id = RuntimeConfig.BUILTIN_PROFILE_ID, name = "On-device Qwen", providerId = "custom",
            baseUrl = rt.baseUrl(), apiKey = rt.apiKey(), model = RuntimeConfig.MODEL_NAME, effort = "", runtimeClient = rt.client,
        )
    }

    override fun plan(task: String, kind: TaskKind): List<ModelProfile> {
        val embedded = builtin()
        if (settings.aiMode == AiMode.OFFLINE) return listOfNotNull(embedded)
        val saved = settings.profiles()
            // The former LM Studio slot is now a settings alias for the bundled on-device runtime.
            // Never send requests to a second computer or create a duplicate local endpoint profile.
            .filter { it.id != RuntimeConfig.BUILTIN_PROFILE_ID && it.providerId != "lmstudio" }
            .sortedBy { if (it.providerId == "openai") 0 else 1 }
            .let { if (settings.fallbackEnabled || settings.aiMode == AiMode.OFFLINE) it else it.take(1) }
        val all = listOfNotNull(embedded) + saved
        val byId = all.associateBy { it.id }
        val candidates = all.map { Candidate(it.id, Endpoints.isLocal(it.baseUrl)) }
        val ordered = RoutePolicy.order(candidates, settings.aiMode, Connectivity.isOnline(context), kind, task, breaker)
        return ordered.mapNotNull { byId[it.id] }
    }

    override fun ready(profile: ModelProfile, hasAlternative: Boolean, status: (String) -> Unit): Boolean {
        if (profile.runtimeClient != null) return builtinReady(hasAlternative, status)
        if (settings.aiMode == AiMode.OFFLINE) {
            status("Offline mode uses only SIMON Local on this phone.")
            return false
        }
        if (!Endpoints.secure(profile.toConfig().baseUrl)) {
            status("OpenAI requires a secure HTTPS connection.")
            return false
        }
        // The only selectable cloud provider is OpenAI. The on-device runtime is handled above.
        // SIMON Local is the bundled phone runtime; never start an external or LAN model server.
        return true
    }

    override fun report(profile: ModelProfile, ok: Boolean) {
        if (ok) breaker.success(profile.id) else breaker.failure(profile.id)
    }

    override fun memoryContext(task: String, profile: ModelProfile): String = try {
        memory()?.promptContext(task, profile.runtimeClient != null, settings.shareMemoryWithCloud).orEmpty()
    } catch (_: RuntimeException) {
        ""
    }

    private fun builtinReady(hasAlternative: Boolean, status: (String) -> Unit): Boolean {
        val rt = runtime ?: return false
        if (!rt.hasModel()) {
            status("The on-device model is not installed. Open Settings and choose Download on-device model; SIMON will not download a large model without your action.")
            return false
        }
        if (rt.health() == ServerHealth.State.OK) { rt.touch(); return true }
        if (hasAlternative) {
            // Another model can answer now; bring this one up in the background for the next question.
            if (startingInBackground.compareAndSet(false, true)) {
                Thread({ try { rt.ensureRunning() } finally { startingInBackground.set(false) } }, "jarvis-runtime-start")
                    .apply { isDaemon = true }.start()
            }
            return false
        }
        status("Starting my on-device model…")
        return rt.ensureRunning()
    }

    /** True when a cloud model is saved, so the on-device model is only a fallback. */
    fun hasCloudModel(): Boolean =
        settings.modelsInOrder().any { it.id != RuntimeConfig.BUILTIN_PROFILE_ID && !Endpoints.isLocal(it.baseUrl) }

    /** Whether the on-device model is the one that will answer first, so loading it ahead of time pays off. */
    fun localFirst(): Boolean = settings.aiMode == AiMode.OFFLINE || !Connectivity.isOnline(context) || !hasCloudModel()

    /** Why the local model could not be used, for the spoken error message. */
    fun localFailureHint(): String {
        val rt = runtime
        if (rt != null && builtin() != null) {
            val d = rt.status.detail
            if (d.isNotBlank()) return d
        }
        return "SIMON Local is not ready. Check the on-device model in Settings."
    }
}

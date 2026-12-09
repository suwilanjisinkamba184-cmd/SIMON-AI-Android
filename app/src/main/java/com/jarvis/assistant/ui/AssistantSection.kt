package com.jarvis.assistant.ui

import android.content.Context
import android.content.Intent
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import android.widget.Toast
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.ChipGroup
import com.google.android.material.materialswitch.MaterialSwitch
import com.jarvis.assistant.R
import com.jarvis.assistant.Settings
import com.jarvis.assistant.ai.AiMode
import com.jarvis.assistant.contacts.PermissionActivity
import com.jarvis.assistant.memory.MemoryActivity
import com.jarvis.assistant.runtime.EmbeddedRuntime
import java.lang.ref.WeakReference

/** Settings card for automatic routing, privacy, memory and the phone-resident local model. */
object AssistantSection {
    fun attach(context: Context, settings: Settings, parent: ViewGroup): () -> Unit {
        val view = LayoutInflater.from(context).inflate(R.layout.view_assistant_section, parent, false)
        parent.addView(view)

        val modeChips = view.findViewById<ChipGroup>(R.id.aiModeChips)
        val modeHint = view.findViewById<TextView>(R.id.aiModeHint)
        modeChips.addChoice(context.getString(R.string.mode_auto), AiMode.AUTO.name.lowercase())
        modeChips.addChoice(context.getString(R.string.mode_online), AiMode.ONLINE.name.lowercase())
        modeChips.addChoice(context.getString(R.string.mode_offline), AiMode.OFFLINE.name.lowercase())
        modeChips.select(settings.aiMode.name.lowercase())
        modeHint.setText(modeHintFor(settings.aiMode))
        modeChips.setOnCheckedStateChangeListener { _, _ ->
            val selected = modeChips.selectedTag ?: AiMode.AUTO.name.lowercase()
            settings.aiMode = AiMode.parse(selected)
            modeHint.setText(modeHintFor(settings.aiMode))
        }

        val langChips = view.findViewById<ChipGroup>(R.id.speechLangChips)
        val langHint = view.findViewById<TextView>(R.id.speechLangHint)
        langChips.addChoice(context.getString(R.string.lang_en), "en")
        langChips.addChoice(context.getString(R.string.lang_hi), "hi")
        langChips.select(settings.speechLanguage)
        langHint.setText(langText(settings.speechLanguage))
        langChips.setOnCheckedStateChangeListener { _, _ ->
            val lang = langChips.selectedTag ?: "en"
            settings.speechLanguage = lang
            langHint.setText(langText(lang))
        }

        view.findViewById<MaterialSwitch>(R.id.confirmSwitch).apply {
            isChecked = settings.confirmSensitive
            setOnCheckedChangeListener { _, checked -> settings.confirmSensitive = checked }
        }
        view.findViewById<MaterialSwitch>(R.id.shareMemorySwitch).apply {
            isChecked = settings.shareMemoryWithCloud
            setOnCheckedChangeListener { _, checked -> settings.shareMemoryWithCloud = checked }
        }
        // No separate Termux or desktop server is required for SIMON Local.
        view.findViewById<MaterialSwitch>(R.id.autoStartSwitch).visibility = View.GONE

        view.findViewById<MaterialButton>(R.id.permissionsButton).setOnClickListener {
            context.startActivity(PermissionActivity.intent(context))
        }
        view.findViewById<MaterialButton>(R.id.memoriesButton).setOnClickListener {
            context.startActivity(Intent(context, MemoryActivity::class.java))
        }
        view.findViewById<MaterialSwitch>(R.id.rememberTasksSwitch).apply {
            isChecked = settings.rememberTasks
            setOnCheckedChangeListener { _, checked -> settings.rememberTasks = checked }
        }

        val runtime = EmbeddedRuntime.get(context)
        val runtimeSwitch = view.findViewById<MaterialSwitch>(R.id.embeddedSwitch)
        val mobileSwitch = view.findViewById<MaterialSwitch>(R.id.mobileDownloadSwitch)
        val status = view.findViewById<TextView>(R.id.runtimeStatus)
        val localStatus = view.findViewById<TextView>(R.id.localStatus)
        val runtimeButton = view.findViewById<MaterialButton>(R.id.runtimeButton)
        runtimeSwitch.visibility = View.VISIBLE
        mobileSwitch.visibility = View.VISIBLE
        status.visibility = View.VISIBLE
        runtimeButton.visibility = View.VISIBLE
        localStatus.visibility = View.VISIBLE

        runtimeSwitch.isChecked = settings.embeddedRuntimeEnabled
        runtimeSwitch.setOnCheckedChangeListener { _, enabled ->
            settings.embeddedRuntimeEnabled = enabled
            if (!enabled) runtime.stop("disabled by owner")
            refreshRuntime(context, settings, runtime, runtimeSwitch, mobileSwitch, runtimeButton, status, localStatus)
        }
        mobileSwitch.isChecked = settings.downloadModelOnMobile
        mobileSwitch.setOnCheckedChangeListener { _, enabled -> settings.downloadModelOnMobile = enabled }

        val statusRef = WeakReference(status)
        val buttonRef = WeakReference(runtimeButton)
        runtime.onStatus = { state ->
            statusRef.get()?.post {
                statusRef.get()?.text = state.detail.ifBlank { state.phase.name.replace('_', ' ') }
                buttonRef.get()?.apply {
                    text = runtimeButtonText(runtime)
                    isEnabled = settings.embeddedRuntimeEnabled && runtime.isSupported() &&
                        state.phase != EmbeddedRuntime.Phase.DOWNLOADING && state.phase != EmbeddedRuntime.Phase.STARTING
                }
            }
        }
        runtimeButton.setOnClickListener {
            if (!settings.embeddedRuntimeEnabled) {
                Toast.makeText(context, "Enable SIMON Local first.", Toast.LENGTH_SHORT).show()
            } else if (!runtime.isSupported()) {
                Toast.makeText(context, "The local runtime is not available in this build for this device.", Toast.LENGTH_LONG).show()
            } else if (!runtime.hasModel()) {
                runtime.startDownloadIfNeeded(settings.downloadModelOnMobile)
            } else if (runtime.status.phase == EmbeddedRuntime.Phase.RUNNING) {
                runtime.stop("owner requested stop")
            } else {
                runtimeButton.isEnabled = false
                Thread({
                    runtime.ensureRunning()
                    runtimeButton.post {
                        runtimeButton.isEnabled = true
                        refreshRuntime(context, settings, runtime, runtimeSwitch, mobileSwitch, runtimeButton, status, localStatus)
                    }
                }, "simon-local-start").apply { isDaemon = true; start() }
            }
            refreshRuntime(context, settings, runtime, runtimeSwitch, mobileSwitch, runtimeButton, status, localStatus)
        }

        return {
            refreshRuntime(context, settings, runtime, runtimeSwitch, mobileSwitch, runtimeButton, status, localStatus)
        }
    }

    private fun refreshRuntime(
        context: Context,
        settings: Settings,
        runtime: EmbeddedRuntime,
        enabledSwitch: MaterialSwitch,
        mobileSwitch: MaterialSwitch,
        button: MaterialButton,
        status: TextView,
        localStatus: TextView,
    ) {
        val enabled = settings.embeddedRuntimeEnabled
        enabledSwitch.isChecked = enabled
        mobileSwitch.isEnabled = enabled
        button.isEnabled = enabled && runtime.isSupported() && runtime.status.phase != EmbeddedRuntime.Phase.DOWNLOADING && runtime.status.phase != EmbeddedRuntime.Phase.STARTING
        button.text = runtimeButtonText(runtime)
        status.text = when {
            !enabled -> "SIMON Local is disabled."
            !runtime.isSupported() -> "This build does not contain the local runtime binary for this device."
            runtime.hasModel() -> when (runtime.status.phase) {
                EmbeddedRuntime.Phase.RUNNING -> "On-device model is running. It will unload after inactivity to free memory."
                EmbeddedRuntime.Phase.STARTING -> "Starting the on-device model…"
                EmbeddedRuntime.Phase.FAILED -> runtime.status.detail.ifBlank { "The local model failed to start." }
                else -> "On-device model is downloaded and ready. It is stored in SIMON's private phone storage."
            }
            else -> runtime.status.detail.ifBlank { "The local model is not downloaded yet (approximately 1 GB). Download only when you choose." }
        }
        localStatus.text = "Local AI runs on this phone. No separate PC, Termux installation or LAN server is required."
    }

    private fun runtimeButtonText(runtime: EmbeddedRuntime): String = when {
        !runtime.isSupported() -> "Local runtime unavailable"
        runtime.status.phase == EmbeddedRuntime.Phase.DOWNLOADING -> "Downloading model…"
        runtime.status.phase == EmbeddedRuntime.Phase.STARTING -> "Starting local model…"
        !runtime.hasModel() -> "Download on-device model"
        runtime.status.phase == EmbeddedRuntime.Phase.RUNNING -> "Stop local model"
        else -> "Start local model"
    }

    private fun modeHintFor(mode: AiMode) = when (mode) {
        AiMode.AUTO -> R.string.mode_auto_hint
        AiMode.ONLINE -> R.string.mode_online_hint
        AiMode.OFFLINE -> R.string.mode_offline_hint
    }

    private fun langText(lang: String) =
        if (lang == "hi") R.string.lang_hi_hint else R.string.lang_en_hint
}

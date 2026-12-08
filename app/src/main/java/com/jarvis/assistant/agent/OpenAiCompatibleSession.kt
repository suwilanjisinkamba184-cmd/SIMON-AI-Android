package com.jarvis.assistant.agent

import android.util.Base64
import android.util.Log
import android.os.SystemClock
import com.jarvis.assistant.ProviderConfig
import com.jarvis.assistant.ai.Endpoints
import com.jarvis.assistant.ai.GeminiModels
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.Call
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.UUID
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

/**
 * Any server that speaks the OpenAI Chat Completions API with tool calling:
 * OpenAI, LM Studio, Ollama, OpenRouter, Gemini, Groq, vLLM, llama.cpp server, ...
 */
class OpenAiCompatibleSession(
    private val config: ProviderConfig,
    system: String,
    toolSpecs: List<ToolSpec>,
) : ChatSession {

    /** A server on this phone: fail fast when it is down, give it time when it is busy reading a long prompt. */
    private val onPhone = Endpoints.isLoopback(config.baseUrl)
    private val onLocalNetwork = Endpoints.isLocal(config.baseUrl)
    private val withTools = toolSpecs.isNotEmpty()

    // One shared client (connection pool and threads); only the timeouts differ per session.
    private val http = (config.runtimeClient ?: SHARED_CLIENT).newBuilder()
        .followRedirects(false)
        .connectTimeout(if (onLocalNetwork) 5 else 20, TimeUnit.SECONDS)
        .readTimeout(
            when {
                onPhone && withTools -> 240L // a phone-control prompt is long and the phone's model is slow
                onPhone -> 90L
                onLocalNetwork -> 180L // a model served by another computer can be slower over Wi-Fi
                else -> 120L
            },
            TimeUnit.SECONDS,
        )
        .build()

    /** "auto" for LM Studio resolves to the model currently loaded by its OpenAI-compatible server. */
    private var model = config.model

    private val cancelled = AtomicBoolean(false)
    private val activeCall = AtomicReference<Call?>(null)

    override fun cancel() {
        cancelled.set(true)
        activeCall.getAndSet(null)?.cancel()
    }

    private val tools = toolsJson(toolSpecs)

    private val messages = mutableListOf(JSONObject().put("role", "system").put("content", system))

    override fun seedHistory(exchanges: List<Pair<String, String>>) {
        if (messages.size != 1) return
        exchanges.takeLast(6).forEach { (user, assistant) ->
            messages += JSONObject().put("role", "user").put("content", user)
            messages += JSONObject().put("role", "assistant").put("content", assistant)
        }
    }

    override fun send(userText: String?, toolOutputs: List<ToolOutput>): AssistantTurn {
        val images = mutableListOf<ByteArray>()
        for (out in toolOutputs) {
            messages += JSONObject().put("role", "tool").put("tool_call_id", out.callId)
                .put("content", if (out.isError) "ERROR: ${out.text}" else out.text)
            out.imageJpeg?.let { images += it }
        }
        if (userText != null || images.isNotEmpty()) {
            // Tool messages can't carry images, so screenshots go in a follow-up user message.
            val parts = JSONArray()
            parts.put(JSONObject().put("type", "text").put("text", userText ?: "Screenshot of the current screen:"))
            images.forEach { jpeg ->
                parts.put(
                    JSONObject().put("type", "image_url").put(
                        "image_url",
                        JSONObject().put("url", "data:image/jpeg;base64," + Base64.encodeToString(jpeg, Base64.NO_WRAP))
                    )
                )
            }
            messages += JSONObject().put("role", "user").put("content", if (images.isEmpty()) userText else parts)
        }

        val requestStartedAt = SystemClock.elapsedRealtime()
        val json = try {
            val response = execute(stream = false)
            val headersAt = SystemClock.elapsedRealtime()
            response.use { resp ->
                val text = resp.body?.string().orEmpty()
                val bodyReadAt = SystemClock.elapsedRealtime()
                if (!resp.isSuccessful) {
                    Log.e("JarvisAPI", "HTTP ${resp.code} from ${config.preset.label}")
                    throw IOException(httpError(resp.code, text))
                }
                val parsed = JSONObject(text)
                val parsedAt = SystemClock.elapsedRealtime()
                Log.i(
                    "JarvisTiming",
                    "provider=${config.preset.label} model=$model " +
                        "headers=${headersAt - requestStartedAt}ms " +
                        "body=${bodyReadAt - headersAt}ms " +
                        "json=${parsedAt - bodyReadAt}ms " +
                        "total=${parsedAt - requestStartedAt}ms"
                )
                parsed
            }
        } finally {
            activeCall.set(null)
        }

        val choice = json.getJSONArray("choices").getJSONObject(0)
        val message = choice.getJSONObject("message")
        val calls = mutableListOf<ToolCall>()
        val rawCalls = message.optJSONArray("tool_calls")
        if (rawCalls != null) {
            for (i in 0 until rawCalls.length()) {
                val c = rawCalls.getJSONObject(i)
                // Some local servers omit ids; the follow-up tool message needs one either way.
                if (c.optString("id").isBlank()) c.put("id", "call_" + UUID.randomUUID().toString().take(8))
                val fn = c.getJSONObject("function")
                val args = when (val a = fn.opt("arguments")) {
                    is JSONObject -> a
                    is String -> runCatching { JSONObject(a.ifBlank { "{}" }) }.getOrElse { JSONObject() }
                    else -> JSONObject()
                }
                calls += ToolCall(c.getString("id"), fn.getString("name"), args)
            }
        }
        messages += JSONObject().put("role", "assistant")
            .put("content", message.optString("content", "").takeUnless { message.isNull("content") } ?: "")
            .apply { if (rawCalls != null && rawCalls.length() > 0) put("tool_calls", rawCalls) }

        val finish = choice.optString("finish_reason")
        val note = if (finish == "length") "Response was cut off (max tokens)." else null
        return AssistantTurn(message.optString("content", "").takeUnless { message.isNull("content") } ?: "", calls, note)
    }

    private fun buildBody(stream: Boolean): JSONObject = JSONObject()
        .put("model", model)
        .put("messages", JSONArray(trimmedHistory()))
        .apply {
            // Only the small model on this phone gets a cap. Cloud models had none in the first versions, and Gemini 2.5
            // counts its thinking against the cap: 512 tokens were often all spent thinking, leaving an empty reply or
            // "Response was cut off" instead of the next action.
            if (onPhone) put("max_tokens", maxTokens())
            if (stream) put("stream", true)
            if (tools.length() > 0) {
                put("tools", tools)
                put("tool_choice", "auto")
            }
            if (onPhone) {
                // llama.cpp options: reuse the cached start of the prompt, and answer steadily instead of creatively.
                put("cache_prompt", true)
                put("temperature", 0.3)
            }
        }

    /** Plain chat streams: [onText] gets each piece as it arrives, so speech can start with the first sentence. */
    override fun send(userText: String?, toolOutputs: List<ToolOutput>, onText: (String) -> Unit): AssistantTurn {
        // A reply with tool calls is only usable whole, so anything involving tools is not streamed.
        if (tools.length() > 0 || toolOutputs.isNotEmpty() || userText == null) return super.send(userText, toolOutputs, onText)
        messages += JSONObject().put("role", "user").put("content", userText)

        val startedAt = SystemClock.elapsedRealtime()
        var firstTokenAt = 0L
        val text = StringBuilder()
        try {
            execute(stream = true).use { resp ->
                if (!resp.isSuccessful) {
                    val err = resp.body?.string().orEmpty()
                    Log.e("JarvisAPI", "HTTP ${resp.code}: $err")
                    throw IOException(httpError(resp.code, err))
                }
                val reader = (resp.body ?: throw IOException("Empty response")).byteStream().bufferedReader()
                while (true) {
                    if (cancelled.get()) throw IOException("Cancelled")
                    val line = reader.readLine() ?: break
                    val event = SseParser.parseLine(line)
                    if (event is SseParser.Event.Done) break
                    if (event is SseParser.Event.Text) {
                        if (text.isEmpty()) firstTokenAt = SystemClock.elapsedRealtime()
                        text.append(event.text)
                        onText(event.text)
                    }
                }
            }
        } finally {
            activeCall.set(null)
        }
        val now = SystemClock.elapsedRealtime()
        Log.i("JarvisTiming", "stream provider=${config.preset.label} firstToken=${if (firstTokenAt > 0) firstTokenAt - startedAt else -1}ms total=${now - startedAt}ms chars=${text.length}")
        messages += JSONObject().put("role", "assistant").put("content", text.toString())
        return AssistantTurn(text.toString(), emptyList(), null)
    }

    /**
     * Sends the conversation and returns the response, still open. For Gemini, "auto" is resolved first, and a model that
     * no longer exists (HTTP 404) is swapped for a supported one and the request is sent once more.
     */
    private fun execute(stream: Boolean): okhttp3.Response {
        resolveLocalModelIfNeeded()
        val gemini = GeminiModels.isGemini(config)
        if (gemini && GeminiModels.isAuto(model)) model = GeminiModels.resolve(http, config)
        // A model that hit its limit earlier (today's allowance, or this minute's) is skipped, not asked again.
        else if (gemini && GeminiModels.isLimited(config, model)) runCatching { GeminiModels.alternative(http, config, model) }.getOrNull()?.let { model = it }
        var retried = false
        var switches = 0
        var waits = 0
        while (true) {
            val bodyText = buildBody(stream).toString()
            Log.i("JarvisTiming", "request provider=${config.preset.label} model=$model stream=$stream local=$onPhone promptChars=${bodyText.length}")
            val request = Request.Builder()
                .url(config.baseUrl.trimEnd('/') + "/chat/completions")
                .apply { if (config.apiKey.isNotBlank()) header("Authorization", "Bearer ${config.apiKey}") }
                .post(bodyText.toRequestBody("application/json".toMediaType()))
                .build()
            if (cancelled.get()) throw IOException("Cancelled")
            val call = http.newCall(request)
            activeCall.set(call)
            if (cancelled.get()) call.cancel()
            val response = call.execute()
            if (response.code == 404 && gemini && !retried) {
                val retired = model
                GeminiModels.forget(config)
                val replacement = runCatching { GeminiModels.resolve(http, config) }.getOrNull()
                if (replacement != null && replacement != retired) {
                    response.close()
                    Log.w("JarvisAPI", "Gemini model $retired is unavailable; using $replacement")
                    model = replacement
                    retried = true
                    continue
                }
            }
            if (response.code == 429) {
                val body = runCatching { response.peekBody(64 * 1024).string() }.getOrDefault("")
                val limit = GeminiModels.parseLimit(body, response.header("Retry-After"))
                if (gemini && switches < MAX_MODEL_SWITCHES) {
                    // Each Gemini model has its own allowance: move to another one instead of stopping.
                    GeminiModels.markLimited(config, model, if (limit.perDay) GeminiModels.untilDailyReset() else limit.retryAfterMs ?: 60_000L)
                    val other = runCatching { GeminiModels.alternative(http, config, model) }.getOrNull()
                    if (other != null) {
                        response.close()
                        Log.w("JarvisAPI", "Gemini model $model hit its limit; using $other")
                        status?.invoke("$model reached its limit, switching to $other…")
                        model = other
                        switches++
                        continue
                    }
                }
                val wait = limit.retryAfterMs ?: DEFAULT_RATE_WAIT_MS
                if (!limit.perDay && waits == 0 && wait <= MAX_RATE_WAIT_MS) {
                    response.close()
                    status?.invoke("Rate limit reached, trying again in ${(wait + 999) / 1000} seconds…")
                    pause(wait)
                    waits++
                    continue
                }
                response.close()
                val quotaCode = runCatching {
                    val root = JSONObject(body)
                    val error = root.optJSONObject("error")
                    error?.optString("code").orEmpty() + " " + error?.optString("type").orEmpty()
                }.getOrDefault("").lowercase()
                val quotaMessage = if (!gemini && (quotaCode.contains("insufficient_quota") ||
                    quotaCode.contains("credit_balance_exhausted") || quotaCode.contains("spend_limit") ||
                    quotaCode.contains("usage_limit") || body.contains("quota", true) ||
                    body.contains("billing", true) || body.contains("credit balance", true))) {
                    "OpenAI API access is blocked by an exhausted credit balance or spending limit. Check API billing and project limits; retrying will not restore quota."
                } else "${config.preset.label} is getting too many requests from your key right now. Give it a minute and try again."
                throw RateLimited(if (gemini) GeminiModels.limitMessage(limit) else quotaMessage)
            }
            return response
        }
    }


    /** LM Studio exposes the currently available model IDs at GET /v1/models. */
    private fun resolveLocalModelIfNeeded() {
        if (config.preset.id != "lmstudio" || (model.isNotBlank() && !model.equals("auto", true))) return
        val request = Request.Builder()
            .url(config.baseUrl.trimEnd('/') + "/models")
            .apply { if (config.apiKey.isNotBlank()) header("Authorization", "Bearer ${config.apiKey}") }
            .get()
            .build()
        http.newCall(request).execute().use { response ->
            val body = response.body?.string().orEmpty()
            if (!response.isSuccessful) throw IOException(httpError(response.code, body))
            val data = runCatching { JSONObject(body).optJSONArray("data") }.getOrNull()
            val available = data?.let { list ->
                (0 until list.length()).mapNotNull { list.optJSONObject(it)?.optString("id")?.takeIf(String::isNotBlank) }
            }.orEmpty()
            model = available.firstOrNull()
                ?: throw IOException("LM Studio is reachable, but it has no model available. Load a chat model in LM Studio and start its local server.")
        }
    }

    private fun httpError(code: Int, body: String): String {
        val detail = runCatching {
            val root = JSONObject(body)
            val error = root.opt("error")
            when (error) {
                is JSONObject -> error.optString("message").ifBlank { error.optString("code") }
                is String -> error
                else -> root.optString("message")
            }
        }.getOrNull().orEmpty().take(220)
        val provider = config.preset.label
        val suffix = detail.takeIf { it.isNotBlank() }?.let { " Details: $it" }.orEmpty()
        return when (code) {
            400 -> "$provider rejected the request. Check the selected model and its chat/tool support.$suffix"
            401, 403 -> "$provider rejected the API key or access permission. Check the key and server authentication.$suffix"
            404 -> "$provider could not find the requested model or API endpoint. Check the model ID and server URL.$suffix"
            408, 504 -> "$provider timed out. Try again or use a smaller/faster model.$suffix"
            429 -> "$provider rate or usage limit was reached. Check your API quota and retry later.$suffix"
            in 500..599 -> "$provider is temporarily unavailable. Try again shortly.$suffix"
            else -> "$provider returned HTTP $code.$suffix"
        }
    }

    @Volatile private var status: ((String) -> Unit)? = null
    override fun onStatus(listener: (String) -> Unit) { status = listener }

    /** Waits [ms], giving up at once if the request is cancelled. */
    private fun pause(ms: Long) {
        val end = System.nanoTime() + ms * 1_000_000
        while (System.nanoTime() < end) {
            if (cancelled.get()) throw IOException("Cancelled")
            Thread.sleep(200)
        }
    }

    private fun maxTokens(): Int = if (withTools) 320 else 160

    /**
     * Screen dumps are large and only the latest one matters, so older ones are shortened before
     * sending. This keeps long tasks inside the small context windows local models often have.
     */
    private fun trimmedHistory(): List<JSONObject> {
        val observationIdx = messages.indices.filter { i ->
            val m = messages[i]
            m.optString("role") == "tool" || (m.optString("role") == "user" && m.opt("content") is JSONArray)
        }
        // A cloud model sees its last three screens in full, as in the first versions; the phone's small model one.
        val keep = observationIdx.takeLast(if (onPhone) 1 else KEEP_FULL_OBSERVATIONS).toSet()
        return messages.mapIndexed { i, m ->
            if (i !in observationIdx || i in keep) return@mapIndexed m
            val copy = JSONObject(m.toString())
            when (val c = copy.opt("content")) {
                is String -> copy.put("content", c.substringBefore(SCREEN_MARKER).trim() + "\n(older screen omitted)")
                is JSONArray -> copy.put("content", "(older screenshot omitted)")
            }
            copy
        }
    }

    companion object {
        private const val KEEP_FULL_OBSERVATIONS = 3
        /** How many other Gemini models to try when one hits its limit. */
        private const val MAX_MODEL_SWITCHES = 3
        /** The longest wait for a per-minute limit before giving up; the user is waiting for an answer. */
        private const val MAX_RATE_WAIT_MS = 30_000L
        private const val DEFAULT_RATE_WAIT_MS = 10_000L
        const val SCREEN_MARKER = "=== SCREEN"
        private val SHARED_CLIENT: OkHttpClient by lazy { OkHttpClient.Builder().build() }

        /** The OpenAI "tools" array for [specs]. Also used to warm the local model's prompt cache. */
        fun toolsJson(specs: List<ToolSpec>): JSONArray = JSONArray().apply {
            specs.forEach { spec ->
                put(
                    JSONObject().put("type", "function").put(
                        "function",
                        JSONObject().put("name", spec.name).put("description", spec.description).put("parameters", spec.parameters),
                    ),
                )
            }
        }
    }
}

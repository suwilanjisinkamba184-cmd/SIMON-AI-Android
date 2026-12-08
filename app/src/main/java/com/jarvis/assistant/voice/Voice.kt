package com.jarvis.assistant.voice

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.jarvis.assistant.CLOUD_VOICES
import com.jarvis.assistant.Settings
import com.jarvis.assistant.ai.AiMode
import com.jarvis.assistant.ai.Endpoints

interface VoiceEngine {
    /** Speak [text], replacing anything currently being said. [onDone] runs on the main thread. */
    fun speak(text: String, onDone: () -> Unit)
    fun shutdown()
}

/**
 * SIMON's speech output. Kokoro is the only local speech engine; Android system TTS is never used.
 * Optional non-Google cloud voices may be selected explicitly. If cloud speech fails, SIMON falls
 * back to local Kokoro. If Kokoro is unavailable, the failure is exposed to the UI rather than
 * silently switching to a system engine.
 */
class Speaker(context: Context, private val offlineOnly: Boolean = false) {
    private val app = context.applicationContext
    private val settings = Settings(app)
    private val cloud by lazy { CloudVoice() }
    private var usedCloud = false
    private var speakingWithKokoro = false
    @Volatile private var playbackFailedState = false
    private var configurationError: String? = null
    @Volatile private var measurable = false

    private val kokoroReady get() = Kokoro.isInstalled(app) && !Kokoro.failed
    val usingKokoro get() = kokoroReady && settings.voiceEngine == "kokoro"
    val canSpeakOffline get() = kokoroReady
    val playbackFailed get() = playbackFailedState

    private fun cloudConfig() = CLOUD_VOICES
        .firstOrNull { it.id == settings.voiceEngine && it.id != "gemini" }
        ?.let { preset -> settings.cloudVoice(preset.id).takeIf { !preset.needsKey || it.apiKey.isNotBlank() } }

    val lastError: String?
        get() = configurationError
            ?: if (cloudConfig() != null || settings.voiceEngine in CLOUD_VOICES.map { it.id } && settings.voiceEngine != "gemini") {
                cloud.lastError
            } else {
                Kokoro.lastError
            }

    fun speak(text: String, onDone: () -> Unit = {}) {
        configurationError = null
        speakingWithKokoro = false
        playbackFailedState = false
        val config = if (offlineOnly || settings.aiMode == AiMode.OFFLINE) null else cloudConfig()
        if (config != null && Endpoints.secure(config.baseUrl)) {
            usedCloud = true
            measurable = true
            cloud.speak(config, text, settings.voiceSpeed, onDone) { speakLocally(text, onDone) }
        } else {
            if (config != null) configurationError = "The selected voice server must use HTTPS. Using local Kokoro instead."
            speakLocally(text, onDone)
        }
    }

    private fun speakLocally(text: String, onDone: () -> Unit) {
        if (!kokoroReady) {
            val localError = Kokoro.lastError
                ?: "Kokoro voice is not ready. Download or repair the local voice model in Settings."
            configurationError = listOfNotNull(configurationError, cloud.lastError, localError).distinct().joinToString("\n")
            playbackFailedState = true
            speakingWithKokoro = false
            Handler(Looper.getMainLooper()).post(onDone)
            return
        }
        measurable = true
        speakingWithKokoro = true
        Kokoro.speak(
            app,
            text,
            settings.kokoroSpeaker,
            settings.voiceSpeed,
            onDone,
        ) {
            val localError = Kokoro.lastError
                ?: "Kokoro could not generate speech. No Android system TTS fallback is configured."
            configurationError = listOfNotNull(configurationError, localError).distinct().joinToString("\n")
            playbackFailedState = true
            speakingWithKokoro = false
            Handler(Looper.getMainLooper()).post(onDone)
        }
    }

    /** Prepare the next local sentence while the current sentence is being played. */
    private fun shouldPrepareLocally(): Boolean {
        if (offlineOnly || settings.aiMode == AiMode.OFFLINE) return true
        val config = cloudConfig() ?: return true
        return !Endpoints.secure(config.baseUrl)
    }

    fun prepare(text: String) {
        if (kokoroReady && shouldPrepareLocally()) {
            Kokoro.prepare(app, text, settings.kokoroSpeaker, settings.voiceSpeed)
        }
    }

    fun warmUp() {
        if (kokoroReady && shouldPrepareLocally()) Kokoro.warmUp(app)
    }

    fun stop() {
        Kokoro.stop()
        if (usedCloud) cloud.stop()
    }

    /** Loudness of the speech playing now (0..1), or null when unavailable. */
    fun level(): Float? = if (measurable) AudioOut.level() else null

    fun shutdown() {
        stop()
    }
}

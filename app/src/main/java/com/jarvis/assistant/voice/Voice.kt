package com.jarvis.assistant.voice

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.jarvis.assistant.Settings

interface VoiceEngine {
    /** Speak [text], replacing anything currently being said. [onDone] runs on the main thread. */
    fun speak(text: String, onDone: () -> Unit)
    fun shutdown()
}

/**
 * SIMON's single speech output engine. Every spoken response and preview uses local Kokoro
 * through sherpa-onnx, regardless of whether the language model is online or offline.
 * If the model is unavailable or generation fails, expose the error; never switch engines.
 */
class Speaker(context: Context, private val offlineOnly: Boolean = false) {
    private val app = context.applicationContext
    private val settings = Settings(app)
    @Volatile private var playbackFailedState = false
    @Volatile private var measurable = false
    private var configurationError: String? = null

    private val kokoroReady get() = Kokoro.isInstalled(app) && !Kokoro.failed
    val usingKokoro get() = kokoroReady
    val canSpeakOffline get() = kokoroReady
    val playbackFailed get() = playbackFailedState
    val lastError: String? get() = configurationError ?: Kokoro.lastError

    fun speak(text: String, onDone: () -> Unit = {}) {
        configurationError = null
        playbackFailedState = false
        if (!kokoroReady) {
            configurationError = Kokoro.lastError
                ?: "Kokoro voice is not ready. Download or repair the local voice model in Settings."
            playbackFailedState = true
            Handler(Looper.getMainLooper()).post(onDone)
            return
        }
        measurable = true
        Kokoro.speak(app, text, settings.kokoroSpeaker, settings.voiceSpeed, onDone) {
            configurationError = Kokoro.lastError
                ?: "Kokoro could not generate speech. No alternate TTS engine is configured."
            playbackFailedState = true
            Handler(Looper.getMainLooper()).post(onDone)
        }
    }

    /** Prepare the next local sentence while the current sentence is being played. */
    fun prepare(text: String) {
        if (kokoroReady) Kokoro.prepare(app, text, settings.kokoroSpeaker, settings.voiceSpeed)
    }

    fun warmUp() {
        if (kokoroReady) Kokoro.warmUp(app)
    }

    fun stop() {
        Kokoro.stop()
    }

    /** Loudness of the speech playing now (0..1), or null when unavailable. */
    fun level(): Float? = if (measurable) AudioOut.level() else null

    fun shutdown() = stop()
}

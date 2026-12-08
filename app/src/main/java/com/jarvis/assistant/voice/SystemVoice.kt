package com.jarvis.assistant.voice

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * SIMON's local voice. Prefer Google's Android TTS engine and an English voice suitable
 * for a composed JARVIS-style delivery. Voice availability depends on the device and
 * installed Google speech data; we never claim a regional voice is present unless found.
 */
class SystemVoice(context: Context) : VoiceEngine {
    private val main = Handler(Looper.getMainLooper())
    private val pending = ConcurrentHashMap<String, () -> Unit>()
    private var initDone = false
    private var ready = false
    private var generation = 0
    var playbackFailed = false
        private set
    private val queued = mutableListOf<Pair<String, () -> Unit>>()

    /** SIMON replies in English by default, regardless of the phone's display language. */
    @Volatile var locale: Locale? = Locale.forLanguageTag("en-ZA")
    private var appliedLocale: Locale? = null

    private val tts: TextToSpeech = TextToSpeech(
        context.applicationContext,
        { status ->
            main.post {
                initDone = true
                ready = status == TextToSpeech.SUCCESS
                if (ready) configureJarvisVoice()
                queued.forEach { (t, cb) ->
                    if (ready) speak(t, cb) else { playbackFailed = true; cb() }
                }
                queued.clear()
            }
        },
        GOOGLE_TTS_ENGINE,
    )

    init {
        tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) = Unit
            override fun onDone(utteranceId: String?) = finish(utteranceId)
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) = finish(utteranceId, failed = true)
            override fun onError(utteranceId: String?, errorCode: Int) = finish(utteranceId, failed = true)
        })
    }

    /** Select the best installed English voice and tune delivery towards a calm, measured assistant. */
    private fun configureJarvisVoice() {
        val wanted = locale ?: Locale.forLanguageTag("en-ZA")
        val installed = runCatching { tts.voices.orEmpty() }.getOrDefault(emptySet())
        val candidates = listOf(
            wanted,
            Locale.forLanguageTag("en-ZA"),
            Locale.UK,
            Locale.US,
        ).distinct()
        val selected: Voice? = candidates.firstNotNullOfOrNull { language ->
            installed.asSequence()
                .filter { it.locale.language == language.language && it.locale.country == language.country }
                .sortedWith(compareBy<Voice>({ it.isNetworkConnectionRequired }, { -it.quality }, { it.latency }))
                .firstOrNull()
        } ?: installed.firstOrNull { it.locale.language == "en" }
        if (selected != null) {
            runCatching { tts.voice = selected }
            appliedLocale = selected.locale
        } else {
            val fallback = wanted.takeIf { tts.isLanguageAvailable(it) >= TextToSpeech.LANG_AVAILABLE }
                ?: Locale.UK.takeIf { tts.isLanguageAvailable(it) >= TextToSpeech.LANG_AVAILABLE }
                ?: Locale.US
            if (tts.isLanguageAvailable(fallback) >= TextToSpeech.LANG_AVAILABLE) {
                tts.language = fallback
                appliedLocale = fallback
            }
        }
        // Slightly slower and lower-pitched than the Android defaults for a composed,
        // authoritative delivery. The exact timbre remains determined by Google's installed voice.
        tts.setSpeechRate(JARVIS_SPEECH_RATE)
        tts.setPitch(JARVIS_PITCH)
    }

    private fun finish(id: String?, failed: Boolean = false) {
        val cb = id?.let { pending.remove(it) } ?: return
        main.post { playbackFailed = failed; cb() }
    }

    override fun speak(text: String, onDone: () -> Unit) {
        val ticket = generation
        main.post {
            if (generation != ticket) return@post
            playbackFailed = false
            if (!initDone) { queued += text to onDone; return@post }
            if (!ready) { playbackFailed = true; onDone(); return@post }
            if (locale != null && locale != appliedLocale) configureJarvisVoice()
            val id = UUID.randomUUID().toString()
            pending[id] = onDone
            if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) == TextToSpeech.ERROR) {
                finish(id, failed = true)
            }
        }
    }

    /** Stops speaking. Callbacks for the interrupted speech are dropped. */
    fun stop() {
        generation++
        pending.clear()
        queued.clear()
        tts.stop()
    }

    override fun shutdown() {
        stop()
        tts.shutdown()
    }

    companion object {
        const val GOOGLE_TTS_ENGINE = "com.google.android.tts"
        const val JARVIS_SPEECH_RATE = 0.94f
        const val JARVIS_PITCH = 0.90f
    }
}

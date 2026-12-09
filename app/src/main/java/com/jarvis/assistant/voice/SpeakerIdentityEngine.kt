package com.jarvis.assistant.voice

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import com.k2fsa.sherpa.onnx.OnlineStream
import com.k2fsa.sherpa.onnx.SpeakerEmbeddingExtractor
import com.k2fsa.sherpa.onnx.SpeakerEmbeddingExtractorConfig
import com.k2fsa.sherpa.onnx.SpeakerEmbeddingManager
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.nio.ByteBuffer
import java.security.KeyStore
import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONArray
import org.json.JSONObject

/**
 * On-device, consent-based speaker identification. Only registered names are returned;
 * an unregistered voice is always reported as Unknown. This is identification, not secure
 * authentication, and must never authorise unlocking, payments or other sensitive actions.
 */
class SpeakerIdentityEngine(context: Context) {
    data class Profile(val name: String, val embeddings: List<FloatArray>)

    private val app = context.applicationContext
    private val modelFile = File(File(app.filesDir, "models/speaker"), MODEL_NAME)
    private val store = EncryptedSpeakerProfileStore(app)
    private val modelPrefs = app.getSharedPreferences("simon_speaker_model", Context.MODE_PRIVATE)

    // Avoid hashing a 26 MB model on every Settings redraw. Verify on download and again before loading.
    fun isModelInstalled(): Boolean =
        modelFile.isFile && modelFile.length() == MODEL_BYTES && modelPrefs.getBoolean("verified", false)

    /** Downloads the ~26.5 MB English speaker embedding model and verifies its SHA-256. */
    fun downloadModel() {
        if (isModelInstalled()) return
        modelFile.parentFile?.mkdirs()
        val partial = File(modelFile.path + ".part")
        val connection = (URL(MODEL_URL).openConnection() as HttpURLConnection).apply {
            connectTimeout = 20_000
            readTimeout = 60_000
            instanceFollowRedirects = true
        }
        try {
            connection.connect()
            require(connection.responseCode in 200..299) { "Speaker model download failed: HTTP ${connection.responseCode}" }
            connection.inputStream.use { input ->
                partial.outputStream().use { output ->
                    val buffer = ByteArray(64 * 1024)
                    while (true) {
                        val count = input.read(buffer)
                        if (count < 0) break
                        output.write(buffer, 0, count)
                    }
                }
            }
        } finally {
            connection.disconnect()
        }
        require(partial.length() == MODEL_BYTES && sha256(partial) == MODEL_SHA256) {
            partial.delete()
            "Speaker model failed its integrity check. Please retry the download."
        }
        if (modelFile.exists()) modelFile.delete()
        check(partial.renameTo(modelFile)) { "Could not install the speaker model in SIMON's private storage." }
        modelPrefs.edit().putBoolean("verified", true).apply()
    }

    fun enroll(name: String, samples: FloatArray, sampleRate: Int = SAMPLE_RATE) {
        require(name.trim().length in 2..48) { "Enter a name between 2 and 48 characters." }
        require(samples.size >= sampleRate * 3) { "Please record at least three seconds of clear speech." }
        val embedding = computeEmbedding(samples, sampleRate)
        store.add(name.trim(), embedding)
    }

    fun identify(samples: FloatArray, sampleRate: Int = SAMPLE_RATE, threshold: Float = MATCH_THRESHOLD): String {
        require(samples.size >= sampleRate * 2) { "Please record at least two seconds of clear speech." }
        val profiles = store.readAll()
        if (profiles.isEmpty()) return UNKNOWN
        val extractor = newExtractor()
        val manager = SpeakerEmbeddingManager(extractor.dim())
        try {
            profiles.forEach { profile ->
                check(manager.add(profile.name, profile.embeddings.toTypedArray())) {
                    "Could not load the saved voice profile for ${profile.name}."
                }
            }
            val query = computeEmbedding(extractor, samples, sampleRate)
            return manager.search(query, threshold).orEmpty().ifBlank { UNKNOWN }
        } finally {
            manager.release()
            extractor.release()
        }
    }

    fun profiles(): List<String> = store.readAll().map { it.name }

    fun remove(name: String) = store.remove(name)

    private fun computeEmbedding(samples: FloatArray, sampleRate: Int): FloatArray {
        val extractor = newExtractor()
        return try {
            computeEmbedding(extractor, samples, sampleRate)
        } finally {
            extractor.release()
        }
    }

    private fun computeEmbedding(extractor: SpeakerEmbeddingExtractor, samples: FloatArray, sampleRate: Int): FloatArray {
        val stream: OnlineStream = extractor.createStream()
        return try {
            stream.acceptWaveform(samples, sampleRate)
            stream.inputFinished()
            check(extractor.isReady(stream)) { "The voice sample was too short or unclear. Please record again." }
            extractor.compute(stream)
        } finally {
            stream.release()
        }
    }

    private fun newExtractor(): SpeakerEmbeddingExtractor {
        check(modelFile.isFile && modelFile.length() == MODEL_BYTES && sha256(modelFile) == MODEL_SHA256) {
            modelPrefs.edit().putBoolean("verified", false).apply()
            "The local speaker model is missing or failed its integrity check. Download it again."
        }
        modelPrefs.edit().putBoolean("verified", true).apply()
        val config = SpeakerEmbeddingExtractorConfig(
            model = modelFile.absolutePath,
            numThreads = 1,
            debug = false,
            provider = "cpu",
        )
        return SpeakerEmbeddingExtractor(config = config)
    }

    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().buffered().use { input ->
            val buffer = ByteArray(64 * 1024)
            while (true) {
                val count = input.read(buffer)
                if (count < 0) break
                digest.update(buffer, 0, count)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    private class EncryptedSpeakerProfileStore(private val context: Context) {
        private val file = File(context.filesDir, "private/speaker-profiles.enc")

        @Synchronized fun readAll(): List<Profile> {
            if (!file.isFile) return emptyList()
            val bytes = file.readBytes()
            require(bytes.size > NONCE_BYTES) { "Stored voice profiles are damaged." }
            val nonce = bytes.copyOfRange(0, NONCE_BYTES)
            val encrypted = bytes.copyOfRange(NONCE_BYTES, bytes.size)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, nonce))
            val json = JSONArray(String(cipher.doFinal(encrypted), Charsets.UTF_8))
            return (0 until json.length()).map { index ->
                val item = json.getJSONObject(index)
                val vectors = item.getJSONArray("embeddings")
                val embeddings = (0 until vectors.length()).map { v ->
                    val values = vectors.getJSONArray(v)
                    FloatArray(values.length()) { i -> values.getDouble(i).toFloat() }
                }
                Profile(item.getString("name"), embeddings)
            }
        }

        @Synchronized fun add(name: String, embedding: FloatArray) {
            val profiles = readAll().toMutableList()
            val index = profiles.indexOfFirst { it.name.equals(name, true) }
            if (index >= 0) {
                val old = profiles[index]
                profiles[index] = old.copy(embeddings = (old.embeddings + listOf(embedding)).takeLast(MAX_SAMPLES))
            } else {
                require(profiles.size < MAX_PROFILES) { "SIMON can store up to $MAX_PROFILES speaker profiles." }
                profiles += Profile(name, listOf(embedding))
            }
            writeAll(profiles)
        }

        @Synchronized fun remove(name: String) {
            writeAll(readAll().filterNot { it.name.equals(name, true) })
        }

        private fun writeAll(profiles: List<Profile>) {
            val json = JSONArray()
            profiles.forEach { profile ->
                val vectors = JSONArray()
                profile.embeddings.forEach { vector ->
                    val values = JSONArray()
                    vector.forEach { values.put(it.toDouble()) }
                    vectors.put(values)
                }
                json.put(JSONObject().put("name", profile.name).put("embeddings", vectors))
            }
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, key())
            val encrypted = cipher.doFinal(json.toString().toByteArray(Charsets.UTF_8))
            val output = ByteBuffer.allocate(cipher.iv.size + encrypted.size).put(cipher.iv).put(encrypted).array()
            file.parentFile?.mkdirs()
            val temp = File(file.path + ".tmp")
            temp.writeBytes(output)
            if (file.exists()) file.delete()
            check(temp.renameTo(file)) { "Could not save encrypted voice profiles." }
        }

        private fun key(): SecretKey {
            val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
            (ks.getKey(KEY_ALIAS, null) as? SecretKey)?.let { return it }
            val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
            generator.init(
                KeyGenParameterSpec.Builder(
                    KEY_ALIAS,
                    KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
                )
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setRandomizedEncryptionRequired(true)
                    .build(),
            )
            return generator.generateKey()
        }

        companion object {
            private const val KEY_ALIAS = "simon_speaker_profiles_v1"
            private const val NONCE_BYTES = 12
            private const val MAX_PROFILES = 30
            private const val MAX_SAMPLES = 5
        }
    }

    companion object {
        const val SAMPLE_RATE = 16_000
        const val UNKNOWN = "Unknown speaker"
        private const val MATCH_THRESHOLD = 0.60f
        private const val MODEL_NAME = "3dspeaker_speech_eres2net_sv_en_voxceleb_16k.onnx"
        private const val MODEL_BYTES = 26_485_264L
        private const val MODEL_SHA256 = "c4947caf150b8502fdd75bbe4089b971ab1ec42e90ee3ba547faca2cde44d9ee"
        private const val MODEL_URL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/$MODEL_NAME"
    }
}

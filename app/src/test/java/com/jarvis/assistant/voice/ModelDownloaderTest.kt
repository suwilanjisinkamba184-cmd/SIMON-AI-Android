package com.jarvis.assistant.voice

import org.apache.commons.compress.archivers.tar.TarArchiveEntry
import org.apache.commons.compress.archivers.tar.TarArchiveOutputStream
import org.apache.commons.compress.compressors.bzip2.BZip2CompressorOutputStream
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class ModelDownloaderTest {
    @get:Rule val tmp = TemporaryFolder()

    private fun tarBz2(vararg entries: Pair<String, String?>): File {
        val f = tmp.newFile("model.tar.bz2")
        TarArchiveOutputStream(BZip2CompressorOutputStream(f.outputStream())).use { tar ->
            for ((name, content) in entries) {
                val bytes = content?.toByteArray() ?: ByteArray(0)
                tar.putArchiveEntry(TarArchiveEntry(name).apply { size = bytes.size.toLong() })
                tar.write(bytes)
                tar.closeArchiveEntry()
            }
        }
        return f
    }

    @Test
    fun unpacksKokoroLayoutWithoutTopFolder() {
        val archive = tarBz2(
            "kokoro-int8-en-v0_19/" to null,
            "kokoro-int8-en-v0_19/voices.bin" to "v",
            "kokoro-int8-en-v0_19/model.int8.onnx" to "m",
            "kokoro-int8-en-v0_19/tokens.txt" to "tokens",
            "kokoro-int8-en-v0_19/espeak-ng-data/" to null,
            "kokoro-int8-en-v0_19/espeak-ng-data/en_dict" to "d",
        )
        val target = File(tmp.root, "kokoro").apply { mkdirs(); resolve("old.txt").writeText("stale") }
        ModelDownloader.unpack(archive, target, ModelDownloader::openTarBz2)
        assertEquals("v", target.resolve("voices.bin").readText())
        assertEquals("d", target.resolve("espeak-ng-data/en_dict").readText())
        assertTrue("all sherpa-onnx voice assets are present", ModelDownloader.hasKokoroFiles(target))
        assertFalse("old install replaced", target.resolve("old.txt").exists())
        assertFalse("staging cleaned up", File(tmp.root, "kokoro.new").exists())
    }

    @Test
    fun voiceReadinessRejectsMissingRuntimeFiles() {
        val dir = File(tmp.root, "incomplete-kokoro").apply { mkdirs() }
        dir.resolve("model.int8.onnx").writeText("model")
        dir.resolve("voices.bin").writeText("voices")
        dir.resolve("espeak-ng-data").mkdirs()
        dir.resolve("espeak-ng-data/en_dict").writeText("dict")
        assertFalse("tokens.txt is required by sherpa-onnx", ModelDownloader.hasKokoroFiles(dir))
        dir.resolve("tokens.txt").writeText("tokens")
        assertTrue("complete local voice is ready", ModelDownloader.hasKokoroFiles(dir))
    }

    @Test
    fun incompleteVoiceArchiveDoesNotReplaceExistingInstall() {
        val archive = tarBz2(
            "kokoro/model.int8.onnx" to "new-model",
            "kokoro/voices.bin" to "new-voices",
        )
        val target = File(tmp.root, "kokoro").apply {
            mkdirs()
            resolve("model.int8.onnx").writeText("working-model")
            resolve("voices.bin").writeText("working-voices")
            resolve("tokens.txt").writeText("working-tokens")
            resolve("espeak-ng-data").mkdirs()
            resolve("espeak-ng-data/en_dict").writeText("working-dict")
        }
        val failed = runCatching {
            ModelDownloader.unpack(archive, target, ModelDownloader::openTarBz2, ModelDownloader::hasKokoroFiles)
        }.isFailure
        assertTrue("incomplete archive is rejected", failed)
        assertEquals("working-model", target.resolve("model.int8.onnx").readText())
        assertTrue("working voice remains installed", ModelDownloader.hasKokoroFiles(target))
    }

    @Test
    fun wakeAndSpeechReadinessRequireEveryNonEmptyRuntimeFile() {
        val wake = File(tmp.root, "wake").apply { mkdirs() }
        WakeModel.KEEP_FILES.forEach { wake.resolve(it).writeText("model") }
        assertTrue(ModelDownloader.hasWakeWordFiles(wake))
        wake.resolve(WakeModel.ENCODER).writeText("")
        assertFalse("empty wake model files must not count as installed", ModelDownloader.hasWakeWordFiles(wake))

        val speech = File(tmp.root, "speech").apply { mkdirs() }
        SpeechModel.KEEP_FILES.forEach { speech.resolve(it).writeText("model") }
        assertTrue(ModelDownloader.hasSpeechFiles(speech))
        speech.resolve("tokens.txt").writeText("")
        assertFalse("empty speech model files must not count as installed", ModelDownloader.hasSpeechFiles(speech))
    }

    @Test
    fun rejectsPathTraversal() {
        val archive = tarBz2("top/../../evil.txt" to "x")
        val target = File(tmp.root, "kokoro").apply { mkdirs(); resolve("keep.txt").writeText("keep") }
        val failed = runCatching { ModelDownloader.unpack(archive, target, ModelDownloader::openTarBz2) }.isFailure
        assertTrue(failed)
        assertFalse(File(tmp.root.parentFile, "evil.txt").exists())
        assertTrue("existing install untouched", target.resolve("keep.txt").exists())
    }
}

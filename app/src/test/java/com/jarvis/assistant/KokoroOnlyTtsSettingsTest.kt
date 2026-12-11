package com.jarvis.assistant

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class KokoroOnlyTtsSettingsTest {
    private val context: Context = ApplicationProvider.getApplicationContext()

    @Before
    fun reset() {
        context.getSharedPreferences("jarvis", Context.MODE_PRIVATE).edit().clear().commit()
    }

    @Test
    fun legacySystemAndCloudSelectionsAlwaysResolveToKokoro() {
        val settings = Settings(context)
        listOf("system", "gemini", "openai", "elevenlabs", "fish", "custom").forEach { legacy ->
            settings.voiceEngine = legacy
            assertEquals("kokoro", settings.voiceEngine)
        }
    }

    @Test
    fun legacyStoredVoiceEngineIsIgnoredAndMigratedOnWrite() {
        context.getSharedPreferences("jarvis", Context.MODE_PRIVATE)
            .edit().putString("voice_engine", "system").commit()

        val settings = Settings(context)
        assertEquals("kokoro", settings.voiceEngine)
        settings.voiceEngine = "system"
        assertEquals("kokoro", context.getSharedPreferences("jarvis", Context.MODE_PRIVATE)
            .getString("voice_engine", null))
    }
}

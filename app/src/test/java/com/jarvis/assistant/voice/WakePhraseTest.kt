package com.jarvis.assistant.voice

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class WakePhraseTest {
    private val context: Context = ApplicationProvider.getApplicationContext()

    @Test
    fun defaultWakePhraseIsWakeUpSimon() {
        assertEquals("Wake up Simon", WakePhrase.DEFAULT)
        assertTrue(WakePhrase.isValid(WakePhrase.DEFAULT))
    }

    @Test
    fun phraseNormalizationCollapsesWhitespace() {
        assertEquals("Wake up Simon", WakePhrase.normalize("  Wake   up  Simon  "))
    }

    @Test
    fun defaultWakePhraseCanBeTokenizedByBundledOfflineModel() {
        assertEquals(
            "▁WA KE ▁UP ▁S IM ON :2.0 #0.1 @CUSTOM",
            WakePhrase.keyword(context, WakePhrase.DEFAULT),
        )
    }
}

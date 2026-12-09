package com.jarvis.assistant.voice

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WakePhraseTest {
    @Test
    fun defaultWakePhraseIsWakeUpSimon() {
        assertEquals("Wake up Simon", WakePhrase.DEFAULT)
        assertTrue(WakePhrase.isValid(WakePhrase.DEFAULT))
    }

    @Test
    fun phraseNormalizationCollapsesWhitespace() {
        assertEquals("Wake up Simon", WakePhrase.normalize("  Wake   up  Simon  "))
    }
}

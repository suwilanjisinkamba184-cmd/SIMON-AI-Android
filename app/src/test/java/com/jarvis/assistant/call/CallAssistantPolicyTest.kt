package com.jarvis.assistant.call

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class CallAssistantPolicyTest {
    private val context: Context = ApplicationProvider.getApplicationContext()

    @Before
    fun reset() {
        context.getSharedPreferences("simon_call_assistant", Context.MODE_PRIVATE).edit().clear().commit()
    }

    @Test
    fun autoAnswerIsOffByDefaultAndScreenLockGuardIsOn() {
        val policy = CallAssistantPolicy(context)
        assertFalse(policy.autoAnswerEnabled)
        assertTrue(policy.answerOnlyWhenScreenLocked)
        assertEquals(8, policy.autoAnswerDelaySeconds)
    }

    @Test
    fun delayIsBoundedToSafeRange() {
        val policy = CallAssistantPolicy(context)
        policy.autoAnswerDelaySeconds = 1
        assertEquals(3, policy.autoAnswerDelaySeconds)
        policy.autoAnswerDelaySeconds = 90
        assertEquals(30, policy.autoAnswerDelaySeconds)
    }
}

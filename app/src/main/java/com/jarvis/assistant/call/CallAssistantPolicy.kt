package com.jarvis.assistant.call

import android.content.Context

/**
 * Explicit user controls for cellular-call assistance.
 *
 * Auto-answer is off by default. Enabling it is a separate, deliberate choice made by the user.
 * SIMON never records calls and never represents itself as the account owner.
 */
class CallAssistantPolicy(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("simon_call_assistant", Context.MODE_PRIVATE)

    var autoAnswerEnabled: Boolean
        get() = prefs.getBoolean("auto_answer_enabled", false)
        set(value) = prefs.edit().putBoolean("auto_answer_enabled", value).apply()

    var autoAnswerDelaySeconds: Int
        get() = prefs.getInt("auto_answer_delay_seconds", 8).coerceIn(3, 30)
        set(value) = prefs.edit().putInt("auto_answer_delay_seconds", value.coerceIn(3, 30)).apply()

    var answerOnlyWhenScreenLocked: Boolean
        get() = prefs.getBoolean("answer_only_when_screen_locked", true)
        set(value) = prefs.edit().putBoolean("answer_only_when_screen_locked", value).apply()
}

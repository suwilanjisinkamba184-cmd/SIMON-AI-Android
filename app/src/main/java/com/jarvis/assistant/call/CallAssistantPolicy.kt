package com.jarvis.assistant.call

import android.content.Context

/**
 * Legacy persisted call-assistant preferences. This release intentionally exposes no auto-answer
 * control because the cellular AI conversation path and caller disclosure are not implemented.
 * Keep old values readable for migration, but never use them to answer a call.
 */
class CallAssistantPolicy(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("simon_call_assistant", Context.MODE_PRIVATE)

    var autoAnswerEnabled: Boolean
        get() = false
        set(@Suppress("UNUSED_PARAMETER") value) { prefs.edit().putBoolean("auto_answer_enabled", false).apply() }

    var autoAnswerDelaySeconds: Int
        get() = prefs.getInt("auto_answer_delay_seconds", 8).coerceIn(3, 30)
        set(value) = prefs.edit().putInt("auto_answer_delay_seconds", value.coerceIn(3, 30)).apply()

    var answerOnlyWhenScreenLocked: Boolean
        get() = prefs.getBoolean("answer_only_when_screen_locked", true)
        set(value) = prefs.edit().putBoolean("answer_only_when_screen_locked", value).apply()
}

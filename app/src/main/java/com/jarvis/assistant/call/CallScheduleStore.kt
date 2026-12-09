package com.jarvis.assistant.call

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

data class ScheduledCall(
    val id: String,
    val number: String,
    val contactName: String,
    val atMillis: Long,
    val note: String
)

/**
 * Owner-controlled call reminders. The alarm never places a call automatically:
 * it posts a notification that opens Android's dialler after the owner taps it.
 */
class CallScheduleStore(context: Context) {
    private val app = context.applicationContext
    private val prefs = app.getSharedPreferences("simon_call_schedule", Context.MODE_PRIVATE)
    private val alarm = app.getSystemService(AlarmManager::class.java)

    fun all(): List<ScheduledCall> {
        val raw = prefs.getString(KEY_ITEMS, "[]") ?: "[]"
        return runCatching {
            val json = JSONArray(raw)
            (0 until json.length()).mapNotNull { index ->
                val item = json.optJSONObject(index) ?: return@mapNotNull null
                ScheduledCall(
                    id = item.optString("id"),
                    number = item.optString("number"),
                    contactName = item.optString("contactName"),
                    atMillis = item.optLong("atMillis"),
                    note = item.optString("note")
                ).takeIf { it.id.isNotBlank() && it.number.isNotBlank() && it.atMillis > 0L }
            }.sortedBy { it.atMillis }
        }.getOrDefault(emptyList())
    }

    fun add(number: String, contactName: String, atMillis: Long, note: String): ScheduledCall {
        require(number.isNotBlank()) { "A phone number is required." }
        require(atMillis > System.currentTimeMillis()) { "Choose a future date and time." }
        val item = ScheduledCall(UUID.randomUUID().toString(), number.trim(), contactName.trim(), atMillis, note.trim())
        save(all() + item)
        try {
            schedule(item)
        } catch (error: Exception) {
            save(all().filterNot { it.id == item.id })
            throw error
        }
        return item
    }

    fun remove(id: String) {
        val item = all().firstOrNull { it.id == id } ?: return
        cancelAlarm(item.id)
        save(all().filterNot { it.id == id })
    }

    fun retryDelivery(item: ScheduledCall, delayMillis: Long = 15 * 60_000L) {
        val retry = item.copy(atMillis = System.currentTimeMillis() + delayMillis)
        val current = all()
        if (current.none { it.id == item.id }) return
        // Persist the retry time as well as the alarm. Otherwise a reboot during the retry
        // window would restore the original expired timestamp and silently discard the reminder.
        save(current.map { if (it.id == item.id) retry else it })
        schedule(retry)
    }

    fun rescheduleAll() {
        val now = System.currentTimeMillis()
        val current = all()
        // Preserve reminders that expired while the phone was powered off. Deliver them shortly
        // after boot instead of silently deleting them.
        val pending = current.map { item ->
            if (item.atMillis <= now) item.copy(atMillis = now + BOOT_RECOVERY_DELAY_MS) else item
        }
        if (pending != current) save(pending)
        pending.forEach(::schedule)
    }

    private fun save(items: List<ScheduledCall>) {
        val json = JSONArray()
        items.forEach { item ->
            json.put(JSONObject().apply {
                put("id", item.id)
                put("number", item.number)
                put("contactName", item.contactName)
                put("atMillis", item.atMillis)
                put("note", item.note)
            })
        }
        check(prefs.edit().putString(KEY_ITEMS, json.toString()).commit()) {
            "Could not save the scheduled call."
        }
    }

    private fun schedule(item: ScheduledCall) {
        val intent = Intent(app, ScheduledCallReceiver::class.java).apply {
            action = ACTION_FIRE
            putExtra(EXTRA_ID, item.id)
            putExtra(EXTRA_NUMBER, item.number)
            putExtra(EXTRA_NAME, item.contactName)
            putExtra(EXTRA_NOTE, item.note)
        }
        val pending = PendingIntent.getBroadcast(
            app, item.id.hashCode(), intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.atMillis, pending)
            } else {
                alarm.setExact(AlarmManager.RTC_WAKEUP, item.atMillis, pending)
            }
        } catch (_: SecurityException) {
            // Android 12+ may withhold exact-alarm special access. Keep the reminder,
            // but allow the OS to deliver it in its inexact idle-maintenance window.
            alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.atMillis, pending)
        }
    }

    private fun cancelAlarm(id: String) {
        val intent = Intent(app, ScheduledCallReceiver::class.java).apply { action = ACTION_FIRE }
        val pending = PendingIntent.getBroadcast(
            app, id.hashCode(), intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        ) ?: return
        alarm.cancel(pending)
        pending.cancel()
    }

    companion object {
        private const val KEY_ITEMS = "items"
        const val ACTION_FIRE = "com.jarvis.assistant.call.SCHEDULED_CALL"
        const val EXTRA_ID = "schedule_id"
        const val EXTRA_NUMBER = "schedule_number"
        const val EXTRA_NAME = "schedule_name"
        const val EXTRA_NOTE = "schedule_note"
        private const val BOOT_RECOVERY_DELAY_MS = 60_000L
    }
}

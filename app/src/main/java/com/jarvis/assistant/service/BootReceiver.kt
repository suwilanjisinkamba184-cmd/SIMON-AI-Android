package com.jarvis.assistant.service

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.jarvis.assistant.Settings
import com.jarvis.assistant.call.CallScheduleStore

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        runCatching { CallScheduleStore(context).rescheduleAll() }
            .onFailure { Log.w("Jarvis", "scheduled call reminders could not be restored", it) }
        if (!Settings(context).startOnBoot) return
        // Newer Android versions may refuse to start a microphone service at boot; the
        // accessibility service retries once it connects.
        runCatching { JarvisService.startIfSwitchedOn(context) }.onFailure { Log.w("Jarvis", "boot start refused", it) }
    }
}

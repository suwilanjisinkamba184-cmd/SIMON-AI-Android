package com.jarvis.assistant.call

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.app.NotificationManagerCompat
import com.jarvis.assistant.R

/** Delivers a reminder only; the owner must tap Call to open the dialler. */
class ScheduledCallReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != CallScheduleStore.ACTION_FIRE) return
        val id = intent.getStringExtra(CallScheduleStore.EXTRA_ID) ?: return
        val number = intent.getStringExtra(CallScheduleStore.EXTRA_NUMBER) ?: return
        val name = intent.getStringExtra(CallScheduleStore.EXTRA_NAME).orEmpty()
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        val store = CallScheduleStore(context)
        val scheduled = store.all().firstOrNull { it.id == id } ?: return
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) {
            // Do not silently discard a reminder when Android notification permission is off.
            store.retryDelivery(scheduled)
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL, "Scheduled calls", NotificationManager.IMPORTANCE_HIGH)
            )
        }
        val dial = Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", number, null))
        val openDialler = PendingIntent.getActivity(
            context, id.hashCode(), dial,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val title = if (name.isBlank()) "Scheduled call" else "Call $name"
        val body = "Your scheduled call reminder is due."
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText("$body SIMON will not place the call without your action."))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setAutoCancel(true)
            .setContentIntent(openDialler)
            .build()
        val notificationPermissionGranted = Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        if (notificationPermissionGranted) {
            try {
                NotificationManagerCompat.from(context).notify(id.hashCode(), notification)
            } catch (_: SecurityException) {
                store.retryDelivery(scheduled)
                return
            }
        } else {
            store.retryDelivery(scheduled)
            return
        }
        store.remove(id)
    }

    companion object { private const val CHANNEL = "simon_scheduled_calls" }
}

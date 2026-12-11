package com.jarvis.assistant.call

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.InCallService
import android.telecom.VideoProfile
import androidx.core.app.NotificationCompat
import com.jarvis.assistant.R

/**
 * Telecom entry point used only while SIMON holds Android's ROLE_DIALER role.
 * Call audio is controlled by Telecom; this service does not record or intercept it.
 */
class SimonInCallService : InCallService() {
    private val callbacks = mutableMapOf<Call, Call.Callback>()
    private val trackedCalls = linkedSetOf<Call>()

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        trackedCalls += call
        activeCall = call
        val callback = object : Call.Callback() {
            override fun onStateChanged(call: Call, state: Int) {
                if (state == Call.STATE_DISCONNECTED) clear(call) else showCallNotification()
                InCallActivity.refresh()
            }
        }
        callbacks[call] = callback
        call.registerCallback(callback)

        openCallScreen()
        showCallNotification()
        // Automatic answering is intentionally disabled until SIMON can disclose its AI
        // identity to the caller through a supported cellular-call audio path.
    }

    override fun onCallRemoved(call: Call) {
        callbacks.remove(call)?.let { call.unregisterCallback(it) }
        clear(call)
        super.onCallRemoved(call)
    }

    private fun clear(call: Call) {
        trackedCalls.remove(call)
        if (activeCall === call) activeCall = trackedCalls.lastOrNull()
        if (trackedCalls.isEmpty()) {
            runCatching { getSystemService(NotificationManager::class.java)?.cancel(CALL_NOTIFICATION_ID) }
        } else {
            showCallNotification()
        }
        InCallActivity.refresh()
    }

    private fun openCallScreen() {
        val intent = Intent(this, InCallActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        runCatching { startActivity(intent) }
    }

    private fun showCallNotification() {
        if (trackedCalls.isEmpty()) return
        val manager = getSystemService(NotificationManager::class.java) ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            manager.createNotificationChannel(
                NotificationChannel(CALL_CHANNEL_ID, "Ongoing calls", NotificationManager.IMPORTANCE_LOW)
            )
        }
        val openCall = Intent(this, InCallActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        val pending = PendingIntent.getActivity(
            this, 0, openCall, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val caller = activeCall?.details?.handle?.schemeSpecificPart ?: "Call in progress"
        val notification = NotificationCompat.Builder(this, CALL_CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("SIMON AI call")
            .setContentText("$caller · Tap to return to your call")
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(pending)
            .build()
        runCatching { manager.notify(CALL_NOTIFICATION_ID, notification) }
    }

    override fun onBringToForeground(showDialpad: Boolean) {
        super.onBringToForeground(showDialpad)
        openCallScreen()
    }

    companion object {
        private const val CALL_CHANNEL_ID = "simon_ongoing_calls"
        private const val CALL_NOTIFICATION_ID = 4102

        @Volatile var activeCall: Call? = null
            private set

        fun answer() {
            activeCall?.takeIf { it.state == Call.STATE_RINGING }?.answer(VideoProfile.STATE_AUDIO_ONLY)
        }

        fun reject() {
            activeCall?.takeIf { it.state == Call.STATE_RINGING }?.reject(false, null)
        }

        fun end() {
            activeCall?.disconnect()
        }

        fun setSpeaker(enabled: Boolean) {
            routeRequest?.invoke(enabled)
        }

        @Volatile private var speakerOn = false
        val isSpeakerOn: Boolean get() = speakerOn
        @Volatile private var routeRequest: ((Boolean) -> Unit)? = null
    }

    override fun onCallAudioStateChanged(audioState: CallAudioState) {
        super.onCallAudioStateChanged(audioState)
        speakerOn = audioState.route == CallAudioState.ROUTE_SPEAKER
        InCallActivity.refresh()
    }

    override fun onCreate() {
        super.onCreate()
        routeRequest = { enabled ->
            val route = if (enabled) CallAudioState.ROUTE_SPEAKER else CallAudioState.ROUTE_EARPIECE
            setAudioRoute(route)
        }
    }

    override fun onDestroy() {
        callbacks.forEach { (call, callback) -> runCatching { call.unregisterCallback(callback) } }
        callbacks.clear()
        trackedCalls.clear()
        activeCall = null
        speakerOn = false
        routeRequest = null
        runCatching { getSystemService(NotificationManager::class.java)?.cancel(CALL_NOTIFICATION_ID) }
        super.onDestroy()
    }
}

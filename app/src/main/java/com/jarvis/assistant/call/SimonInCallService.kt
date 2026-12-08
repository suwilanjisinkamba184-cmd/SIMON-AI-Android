package com.jarvis.assistant.call

import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.InCallService
import android.telecom.VideoProfile

/**
 * Telecom entry point used only while SIMON holds Android's ROLE_DIALER role.
 * Call audio is controlled by Telecom; this service does not record or intercept it.
 */
class SimonInCallService : InCallService() {
    private val main = Handler(Looper.getMainLooper())
    private val callbacks = mutableMapOf<Call, Call.Callback>()
    private val trackedCalls = linkedSetOf<Call>()

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        trackedCalls += call
        activeCall = call
        val callback = object : Call.Callback() {
            override fun onStateChanged(call: Call, state: Int) {
                if (state == Call.STATE_DISCONNECTED) clear(call)
                InCallActivity.refresh()
            }
        }
        callbacks[call] = callback
        call.registerCallback(callback)

        val intent = Intent(this, InCallActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        runCatching { startActivity(intent) }

        if (call.state == Call.STATE_RINGING && shouldAutoAnswer()) {
            val delay = CallAssistantPolicy(this).autoAnswerDelaySeconds * 1000L
            main.postDelayed({
                if (activeCall === call && call.state == Call.STATE_RINGING && shouldAutoAnswer()) {
                    call.answer(VideoProfile.STATE_AUDIO_ONLY)
                }
            }, delay)
        }
    }

    override fun onCallRemoved(call: Call) {
        callbacks.remove(call)?.let { call.unregisterCallback(it) }
        clear(call)
        super.onCallRemoved(call)
    }

    private fun shouldAutoAnswer(): Boolean {
        val policy = CallAssistantPolicy(this)
        if (!policy.autoAnswerEnabled) return false
        if (!policy.answerOnlyWhenScreenLocked) return true
        val keyguard = getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
        return keyguard?.isKeyguardLocked == true
    }

    private fun clear(call: Call) {
        trackedCalls.remove(call)
        if (activeCall === call) activeCall = trackedCalls.lastOrNull()
        InCallActivity.refresh()
    }

    companion object {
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
        routeRequest = null
        super.onDestroy()
    }
}

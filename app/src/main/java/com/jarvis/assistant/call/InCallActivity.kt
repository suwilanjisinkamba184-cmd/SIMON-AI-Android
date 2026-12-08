package com.jarvis.assistant.call

import android.os.Bundle
import android.telecom.Call
import android.view.Gravity
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.button.MaterialButton
import com.jarvis.assistant.R

/** Minimal incoming/active call UI. Telecom retains ownership of the cellular call audio. */
class InCallActivity : AppCompatActivity() {
    private lateinit var stateText: TextView
    private lateinit var callerText: TextView
    private lateinit var answerButton: MaterialButton
    private lateinit var rejectButton: MaterialButton
    private lateinit var endButton: MaterialButton
    private lateinit var speakerButton: MaterialButton

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(24), dp(24), dp(24), dp(24))
            setBackgroundColor(getColor(R.color.bg))
        }
        callerText = TextView(this).apply {
            textSize = 24f
            gravity = Gravity.CENTER
            setTextColor(getColor(R.color.text))
        }
        stateText = TextView(this).apply {
            textSize = 14f
            gravity = Gravity.CENTER
            setTextColor(getColor(R.color.text_dim))
        }
        root.addView(callerText, match())
        root.addView(stateText, match())
        answerButton = MaterialButton(this).apply {
            text = "Answer"
            setOnClickListener { SimonInCallService.answer(); refresh() }
        }
        rejectButton = MaterialButton(this).apply {
            text = "Decline"
            setOnClickListener { SimonInCallService.reject(); finish() }
        }
        endButton = MaterialButton(this).apply {
            text = "End call"
            setOnClickListener { SimonInCallService.end(); finish() }
        }
        speakerButton = MaterialButton(this).apply {
            setOnClickListener { SimonInCallService.setSpeaker(!SimonInCallService.isSpeakerOn) }
        }
        root.addView(answerButton, match())
        root.addView(rejectButton, match())
        root.addView(endButton, match())
        root.addView(speakerButton, match())
        root.addView(TextView(this).apply {
            text = "SIMON AI can manage call controls. Live AI speech to a cellular caller is not enabled because Android does not expose a universal supported uplink for app-generated audio."
            textSize = 12f
            gravity = Gravity.CENTER
            setTextColor(getColor(R.color.text_dim))
        }, match())
        setContentView(root)
        refresh()
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    private fun refresh() {
        if (!::stateText.isInitialized) return
        val call = SimonInCallService.activeCall
        if (call == null) {
            finish()
            return
        }
        callerText.text = call.details?.handle?.schemeSpecificPart ?: "Unknown caller"
        stateText.text = when (call.state) {
            Call.STATE_RINGING -> "Incoming call"
            Call.STATE_DIALING -> "Calling…"
            Call.STATE_ACTIVE -> "Call connected"
            Call.STATE_HOLDING -> "Call on hold"
            Call.STATE_DISCONNECTED -> "Call ended"
            else -> "Call status unavailable"
        }
        val ringing = call.state == Call.STATE_RINGING
        answerButton.visibility = if (ringing) android.view.View.VISIBLE else android.view.View.GONE
        rejectButton.visibility = if (ringing) android.view.View.VISIBLE else android.view.View.GONE
        endButton.visibility = if (!ringing && call.state != Call.STATE_DISCONNECTED) android.view.View.VISIBLE else android.view.View.GONE
        speakerButton.text = if (SimonInCallService.isSpeakerOn) "Use earpiece" else "Use speaker"
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun match() = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
        topMargin = dp(10)
    }

    companion object {
        @Volatile private var instance: InCallActivity? = null
        fun refresh() { instance?.runOnUiThread { instance?.refresh() } }
    }

    override fun onStart() {
        super.onStart()
        instance = this
    }

    override fun onStop() {
        if (instance === this) instance = null
        super.onStop()
    }
}

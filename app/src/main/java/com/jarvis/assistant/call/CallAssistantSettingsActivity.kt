package com.jarvis.assistant.call

import android.app.role.RoleManager
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.button.MaterialButton
import com.jarvis.assistant.R

/**
 * Honest capability screen for SIMON's Android Telecom integration.
 * This build supports manual call controls only; it does not answer autonomously,
 * inject generated AI speech into cellular calls, or record calls.
 */
class CallAssistantSettingsActivity : AppCompatActivity() {
    private lateinit var roleStatus: TextView

    private val roleRequest = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        refreshRoleStatus()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        title = "Call Assistant"
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(20), dp(20), dp(28))
            setBackgroundColor(getColor(R.color.bg))
        }
        setContentView(ScrollView(this).apply {
            isFillViewport = true
            addView(root)
        })

        root.addView(TextView(this).apply {
            text = "SIMON Call Controls"
            textSize = 24f
            setTextColor(getColor(R.color.text))
        })
        root.addView(TextView(this).apply {
            text = "This Android build can display and manage cellular calls when SIMON is selected as the default Phone app."
            textSize = 14f
            setTextColor(getColor(R.color.text_dim))
            setPadding(0, dp(8), 0, dp(18))
        })

        roleStatus = TextView(this).apply {
            textSize = 14f
            setTextColor(getColor(R.color.text))
        }
        root.addView(roleStatus)
        root.addView(MaterialButton(this).apply {
            text = "Set SIMON as default Phone app"
            setOnClickListener { requestDialerRole() }
        }, match())

        root.addView(TextView(this).apply {
            text = "Available now"
            textSize = 18f
            setTextColor(getColor(R.color.text))
            setPadding(0, dp(22), 0, dp(6))
        })
        root.addView(TextView(this).apply {
            text = "• Incoming-call screen when Android delivers calls to SIMON.\n• Manual answer, decline and end controls.\n• Ongoing-call notification to return to the call.\n• Speaker / earpiece routing through Android Telecom."
            textSize = 13f
            setTextColor(getColor(R.color.text_dim))
        })

        root.addView(TextView(this).apply {
            text = "AI caller: not active in this Android build"
            textSize = 18f
            setTextColor(getColor(R.color.warn))
            setPadding(0, dp(22), 0, dp(6))
        })
        root.addView(TextView(this).apply {
            text = "SIMON does not currently conduct an AI conversation with a cellular caller, auto-answer calls, or record calls. Android Telecom controls cellular audio; standard Android apps do not have a universal supported path for injecting Kokoro-generated speech into every carrier call. Do not enable unattended answering until a supported two-way audio path, clear AI disclosure, consent handling and physical-device tests are complete. The separate SIMON AI client-follow-up calling service is not part of this Android repository."
            textSize = 13f
            setTextColor(getColor(R.color.text_dim))
        })

        root.addView(MaterialButton(this).apply {
            text = "Back"
            setOnClickListener { finish() }
        }, match())
        refreshRoleStatus()
    }

    private fun requestDialerRole() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            roleStatus.text = "Default Phone role requires Android 10 or newer."
            return
        }
        val manager = getSystemService(RoleManager::class.java)
        if (manager == null || !manager.isRoleAvailable(RoleManager.ROLE_DIALER)) {
            roleStatus.text = "Android does not offer the default Phone role on this device."
            return
        }
        if (manager.isRoleHeld(RoleManager.ROLE_DIALER)) {
            refreshRoleStatus()
            return
        }
        roleRequest.launch(manager.createRequestRoleIntent(RoleManager.ROLE_DIALER))
    }

    private fun refreshRoleStatus() {
        val manager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) getSystemService(RoleManager::class.java) else null
        val held = manager?.isRoleHeld(RoleManager.ROLE_DIALER) == true
        roleStatus.text = if (held) "Default Phone role: SIMON is active." else "Default Phone role: not enabled."
        roleStatus.setTextColor(getColor(if (held) R.color.accent else R.color.text_dim))
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun match() = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
        topMargin = dp(10)
    }
}

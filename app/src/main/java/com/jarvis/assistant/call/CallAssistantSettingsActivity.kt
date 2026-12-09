package com.jarvis.assistant.call

import android.app.Activity
import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.button.MaterialButton
import com.google.android.material.materialswitch.MaterialSwitch
import com.google.android.material.slider.Slider
import com.jarvis.assistant.R

/** Settings and the explicit Android default-phone-app consent flow. */
class CallAssistantSettingsActivity : AppCompatActivity() {
    private val policy by lazy { CallAssistantPolicy(this) }
    private lateinit var roleStatus: TextView
    private lateinit var autoAnswer: MaterialSwitch
    private lateinit var delayLabel: TextView
    private lateinit var delay: Slider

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
        val scroll = ScrollView(this).apply {
            isFillViewport = true
            addView(root)
        }
        setContentView(scroll)

        root.addView(TextView(this).apply {
            text = "SIMON Call Assistant"
            textSize = 24f
            setTextColor(getColor(R.color.text))
        })
        root.addView(TextView(this).apply {
            text = "Use Android's supported Telecom role to show incoming calls and let you answer or end them from SIMON."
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

        root.addView(MaterialButton(this).apply {
            text = "Schedule a call"
            setOnClickListener { startActivity(Intent(this@CallAssistantSettingsActivity, ScheduledCallsActivity::class.java)) }
        }, match())

        autoAnswer = MaterialSwitch(this).apply {
            text = "Auto-answer (not available yet)"
            setTextColor(getColor(R.color.text))
            isChecked = false
            isEnabled = false
            setOnCheckedChangeListener { _, checked -> policy.autoAnswerEnabled = checked }
        }
        root.addView(autoAnswer, match())

        root.addView(TextView(this).apply {
            text = "Auto-answer delay"
            textSize = 14f
            setTextColor(getColor(R.color.text))
            setPadding(0, dp(14), 0, 0)
        })
        delayLabel = TextView(this).apply {
            setTextColor(getColor(R.color.text_dim))
            textSize = 13f
        }
        root.addView(delayLabel)
        delay = Slider(this).apply {
            isEnabled = false
            valueFrom = 3f
            valueTo = 30f
            stepSize = 1f
            value = policy.autoAnswerDelaySeconds.toFloat()
            addOnChangeListener { _, value, fromUser ->
                if (fromUser) {
                    policy.autoAnswerDelaySeconds = value.toInt()
                    updateDelayLabel()
                }
            }
        }
        root.addView(delay, match())
        updateDelayLabel()

        root.addView(MaterialSwitch(this).apply {
            isEnabled = false
            text = "Only auto-answer while the screen is locked"
            setTextColor(getColor(R.color.text))
            isChecked = policy.answerOnlyWhenScreenLocked
            setOnCheckedChangeListener { _, checked -> policy.answerOnlyWhenScreenLocked = checked }
        }, match())

        root.addView(TextView(this).apply {
            text = "Automatic answering stays disabled until SIMON can reliably disclose that it is an AI assistant to the caller. The current Android call foundation cannot yet conduct that conversation."
            textSize = 13f
            setTextColor(getColor(R.color.warn))
            setPadding(0, dp(14), 0, 0)
        })
        root.addView(TextView(this).apply {
            text = "Safety and platform limits"
            textSize = 18f
            setTextColor(getColor(R.color.text))
            setPadding(0, dp(22), 0, dp(6))
        })
        root.addView(TextView(this).apply {
            text = "• Automatic answering is currently disabled.\n• SIMON does not record calls.\n• When AI caller conversations are supported, SIMON will disclose that it is an AI assistant.\n• Android does not provide ordinary apps a universal cellular-call audio uplink for generated speech. Live AI conversations with callers therefore remain disabled until verified on your phone and supported by its dialer/audio implementation."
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
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        val manager = getSystemService(RoleManager::class.java) ?: return
        if (!manager.isRoleAvailable(RoleManager.ROLE_DIALER) || manager.isRoleHeld(RoleManager.ROLE_DIALER)) {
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

    private fun updateDelayLabel() {
        delayLabel.text = "${policy.autoAnswerDelaySeconds} seconds"
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun match() = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
        topMargin = dp(10)
    }
}

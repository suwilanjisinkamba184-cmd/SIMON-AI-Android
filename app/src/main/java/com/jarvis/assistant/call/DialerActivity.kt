package com.jarvis.assistant.call

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.telecom.TelecomManager
import android.view.Gravity
import android.view.ViewGroup
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.google.android.material.button.MaterialButton
import com.jarvis.assistant.R

/** Small ACTION_DIAL handler required for Android's default dialer role. */
class DialerActivity : AppCompatActivity() {
    private lateinit var number: EditText

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        title = "SIMON Dialler"
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(20), dp(20), dp(20), dp(20))
            setBackgroundColor(getColor(R.color.bg))
        }
        root.addView(TextView(this).apply {
            text = "SIMON AI Dialler"
            textSize = 22f
            setTextColor(getColor(R.color.text))
        })
        number = EditText(this).apply {
            hint = "Phone number"
            inputType = android.text.InputType.TYPE_CLASS_PHONE
            setSingleLine()
            setText(intent?.data?.schemeSpecificPart.orEmpty())
            setTextColor(getColor(R.color.text))
            setHintTextColor(getColor(R.color.text_dim))
        }
        root.addView(number, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(56)))
        root.addView(MaterialButton(this).apply {
            text = "Call"
            setOnClickListener { placeCall() }
        }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        setContentView(root)
    }

    private fun placeCall() {
        val digits = number.text.toString().trim()
        if (digits.isBlank()) {
            number.error = "Enter a phone number"
            return
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CALL_PHONE) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.CALL_PHONE), 1001)
            return
        }
        val telecom = getSystemService(TelecomManager::class.java)
        telecom.placeCall(Uri.fromParts("tel", digits, null), Bundle())
        finish()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 1001 && grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) placeCall()
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}

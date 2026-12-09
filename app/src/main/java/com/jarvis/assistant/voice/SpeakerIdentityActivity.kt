package com.jarvis.assistant.voice

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Bundle
import android.view.ViewGroup
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

/** Owner-controlled voice profile enrollment and local speaker identification. */
class SpeakerIdentityActivity : AppCompatActivity() {
    private lateinit var engine: SpeakerIdentityEngine
    private lateinit var nameField: EditText
    private lateinit var consent: CheckBox
    private lateinit var status: TextView
    private lateinit var modelButton: Button
    private lateinit var enrollButton: Button
    private lateinit var identifyButton: Button
    private lateinit var profilesBox: LinearLayout

    private val permissionRequest = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) updateControls() else status.text = "Microphone permission is required. No recording was made."
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        engine = SpeakerIdentityEngine(this)
        title = "SIMON Voice Identity"
        buildUi()
        updateControls()
    }

    private fun buildUi() {
        val scroll = ScrollView(this)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(18), dp(20), dp(28))
        }
        scroll.addView(root)
        setContentView(scroll)

        root.addView(TextView(this).apply {
            text = "Registered voice profiles"
            textSize = 22f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
        })
        root.addView(TextView(this).apply {
            text = "SIMON can match a short voice sample to a name you have registered. Profiles and voice embeddings stay encrypted in this phone's private storage."
            textSize = 14f
            setPadding(0, dp(8), 0, dp(12))
        })
        modelButton = Button(this).apply {
            setOnClickListener { runWork("Downloading the speaker model…") { engine.downloadModel(); "Speaker recognition model installed." } }
        }
        root.addView(modelButton, matchWidth())
        nameField = EditText(this).apply {
            hint = "Person's name (for example, Owner)"
            setSingleLine(true)
            setText("Owner")
        }
        root.addView(nameField, matchWidth())
        consent = CheckBox(this).apply {
            text = "This person has agreed to have their voice profile created and stored on this phone."
            textSize = 14f
        }
        root.addView(consent, matchWidth())
        enrollButton = Button(this).apply {
            text = "Enroll voice (record 5 seconds)"
            setOnClickListener {
                if (!consent.isChecked) {
                    status.text = "Please confirm the speaker's consent before enrollment."
                } else if (nameField.text.toString().trim().length < 2) {
                    nameField.error = "Enter a name"
                } else if (!ensureMicPermission()) {
                    return@setOnClickListener
                } else {
                    runWork("Recording for enrollment. Speak naturally for five seconds…") {
                        engine.enroll(nameField.text.toString(), recordFiveSeconds())
                        "Voice profile saved securely on this phone."
                    }
                }
            }
        }
        root.addView(enrollButton, matchWidth())
        identifyButton = Button(this).apply {
            text = "Identify speaker (record 5 seconds)"
            setOnClickListener {
                if (!ensureMicPermission()) return@setOnClickListener
                runWork("Listening for a speaker. Speak naturally for five seconds…") {
                    engine.identify(recordFiveSeconds())
                }
            }
        }
        root.addView(identifyButton, matchWidth())
        status = TextView(this).apply {
            textSize = 14f
            setPadding(0, dp(12), 0, dp(12))
        }
        root.addView(status, matchWidth())
        root.addView(TextView(this).apply {
            text = "Privacy and safety: SIMON only returns names that have been enrolled with consent. Unknown voices remain unknown. Voice matching can be fooled by recordings or imitation, so it must not unlock the phone or approve payments, calls or other sensitive actions."
            textSize = 12f
            setPadding(0, dp(8), 0, dp(14))
        }, matchWidth())
        root.addView(TextView(this).apply {
            text = "Saved profiles"
            textSize = 18f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
        })
        profilesBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(profilesBox, matchWidth())
    }

    private fun updateControls() {
        val installed = engine.isModelInstalled()
        modelButton.text = if (installed) "Speaker model installed" else "Download speaker model (about 26.5 MB)"
        modelButton.isEnabled = !installed
        enrollButton.isEnabled = installed
        identifyButton.isEnabled = installed && engine.profiles().isNotEmpty()
        profilesBox.removeAllViews()
        val names = engine.profiles()
        if (names.isEmpty()) {
            profilesBox.addView(TextView(this).apply { text = "No speakers enrolled yet." })
        } else {
            names.forEach { name ->
                val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
                row.addView(TextView(this).apply { text = name; textSize = 15f }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
                row.addView(Button(this).apply {
                    text = "Remove"
                    setOnClickListener {
                        androidx.appcompat.app.AlertDialog.Builder(this@SpeakerIdentityActivity)
                            .setTitle("Remove $name?")
                            .setMessage("This deletes the encrypted voice profile from this phone.")
                            .setNegativeButton("Cancel", null)
                            .setPositiveButton("Remove") { _, _ -> engine.remove(name); updateControls() }
                            .show()
                    }
                })
                profilesBox.addView(row, matchWidth())
            }
        }
    }

    private fun ensureMicPermission(): Boolean {
        if (hasMicPermission()) return true
        permissionRequest.launch(Manifest.permission.RECORD_AUDIO)
        return false
    }

    private fun hasMicPermission() =
        ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    @SuppressLint("MissingPermission") // recordFiveSeconds checks RECORD_AUDIO before constructing AudioRecord.
    private fun recordFiveSeconds(): FloatArray {
        check(hasMicPermission()) { "Microphone permission is not available." }
        val sampleRate = SpeakerIdentityEngine.SAMPLE_RATE
        val minBuffer = AudioRecord.getMinBufferSize(sampleRate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        check(minBuffer > 0) { "This phone does not support the requested microphone format." }
        val recorder = AudioRecord(
            MediaRecorder.AudioSource.VOICE_RECOGNITION,
            sampleRate,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            maxOf(minBuffer, sampleRate * 2),
        )
        check(recorder.state == AudioRecord.STATE_INITIALIZED) { "Could not start the microphone." }
        val pcm = ShortArray(sampleRate * 5)
        try {
            recorder.startRecording()
            var offset = 0
            while (offset < pcm.size) {
                val count = recorder.read(pcm, offset, pcm.size - offset)
                check(count > 0) { "Microphone recording stopped unexpectedly." }
                offset += count
            }
        } finally {
            runCatching { recorder.stop() }
            recorder.release()
        }
        return FloatArray(pcm.size) { pcm[it] / 32768.0f }
    }

    private fun runWork(message: String, work: () -> String) {
        setBusy(true)
        status.text = message
        Thread({
            val result = runCatching(work)
            runOnUiThread {
                setBusy(false)
                status.text = result.getOrElse { "SIMON could not complete this action: ${it.message ?: it.javaClass.simpleName}" }
                if (result.isSuccess) {
                    val message = result.getOrThrow()
                    Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
                    if (message == "Voice profile saved securely on this phone.") consent.isChecked = false
                }
                updateControls()
            }
        }, "simon-speaker-task").apply { isDaemon = true; start() }
    }

    private fun setBusy(busy: Boolean) {
        modelButton.isEnabled = !busy
        enrollButton.isEnabled = !busy && engine.isModelInstalled()
        identifyButton.isEnabled = !busy && engine.isModelInstalled() && engine.profiles().isNotEmpty()
    }

    private fun matchWidth() = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
        bottomMargin = dp(8)
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}

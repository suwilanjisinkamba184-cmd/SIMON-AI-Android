package com.jarvis.assistant.ui

import android.content.Intent
import android.os.Bundle
import android.widget.EditText
import androidx.appcompat.app.AlertDialog
import com.jarvis.assistant.R
import com.jarvis.assistant.call.CallAssistantSettingsActivity
import com.google.android.material.button.MaterialButton
import com.jarvis.assistant.service.JarvisService
import com.jarvis.assistant.voice.WakePhrase
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import com.jarvis.assistant.KOKORO_VOICES
import com.jarvis.assistant.Settings
import com.jarvis.assistant.databinding.FragmentSettingsBinding
import com.jarvis.assistant.voice.Kokoro
import com.jarvis.assistant.voice.Speaker

class SettingsFragment : Fragment() {

    private var _ui: FragmentSettingsBinding? = null
    private val ui get() = _ui!!
    private lateinit var settings: Settings
    private val refreshers = mutableListOf<() -> Unit>()
    private var preview: Speaker? = null
    private val onDownload: () -> Unit = { refreshers.forEach { it() } }

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, state: Bundle?): View {
        _ui = FragmentSettingsBinding.inflate(inflater, container, false)
        settings = Settings(requireContext())
        val activity = requireActivity()

        // Voice
        ui.engineChips.visibility = View.GONE
        ui.kokoroSection.visibility = View.VISIBLE
        ui.cloudSection.visibility = View.GONE
        refreshers += Setup.bindRows(activity, ui.kokoroRow, listOf(Setup.Item.VOICE))
        KOKORO_VOICES.forEach { ui.voiceChips.addChoice("${it.name} · ${if (it.accent.startsWith("British")) "UK" else "US"}", it.sid.toString()) }
        ui.voiceChips.select(settings.kokoroSpeaker.toString())
        ui.voiceChips.setOnCheckedStateChangeListener { _, _ ->
            ui.voiceChips.selectedTag?.toIntOrNull()?.let {
                settings.kokoroSpeaker = it
                Kokoro.prerender(requireContext(), it, settings.voiceSpeed)
            }
        }
        ui.speed.value = settings.voiceSpeed.coerceIn(0.7f, 1.5f).let { Math.round(it * 20) / 20f }
        ui.speedLabel.text = speedText(ui.speed.value)
        ui.speed.addOnChangeListener { _, value, _ ->
            settings.voiceSpeed = value
            ui.speedLabel.text = speedText(value)
        }
        ui.previewButton.setOnClickListener { previewVoice() }
        // Wake word
        refreshers += Setup.bindRows(activity, ui.wakeRow, listOf(Setup.Item.WAKE_WORD, Setup.Item.SPEECH))
        ui.customWake.text = getString(R.string.wake_phrase_value, settings.wakePromptPhrase)
        ui.customWake.setOnClickListener { editWakePhrase() }
        ui.wakeSwitch.isChecked = settings.wakeWordEnabled
        ui.bootSwitch.isChecked = settings.startOnBoot
        ui.wakeSwitch.setOnCheckedChangeListener { _, v -> settings.wakeWordEnabled = v }
        ui.bootSwitch.setOnCheckedChangeListener { _, v -> settings.startOnBoot = v }
        ui.bargeSwitch.isChecked = settings.interruptByTalking
        ui.bargeSwitch.setOnCheckedChangeListener { _, v -> settings.interruptByTalking = v }
        ui.followUpSwitch.isChecked = settings.followUp
        ui.followUpSwitch.setOnCheckedChangeListener { _, v -> settings.followUp = v }


        // Permissions
        refreshers += Setup.bindRows(activity, ui.permissionRows, listOf(Setup.Item.MICROPHONE, Setup.Item.PHONE_CONTROL, Setup.Item.BACKGROUND))

        // About you
        ui.notes.setText(settings.personalNotes)
        ui.appTips.setText(settings.appTips)
        ui.maxSteps.setText(settings.maxSteps.toString())
        ui.islandSwitch.isChecked = settings.showIsland
        ui.islandSwitch.setOnCheckedChangeListener { _, v -> settings.showIsland = v }
        ui.bubbleSwitch.isChecked = settings.showBubble
        ui.bubbleSwitch.setOnCheckedChangeListener { _, v -> settings.showBubble = v }
        ui.screenshotSwitch.isChecked = settings.allowScreenshots
        ui.screenshotSwitch.setOnCheckedChangeListener { _, v -> settings.allowScreenshots = v }

        ui.rerunSetup.setOnClickListener {
            startActivity(Intent(requireContext(), OnboardingActivity::class.java))
        }
        // Assistant behaviour: AI mode, voice language, safety and memory switches, on-phone model status.
        runCatching {
            refreshers += AssistantSection.attach(requireContext(), settings, ui.scroll.getChildAt(0) as ViewGroup)
        }.onFailure { android.util.Log.e("Settings", "could not add the Assistant section", it) }

        val content = ui.scroll.getChildAt(0) as? ViewGroup
        content?.addView(MaterialButton(requireContext()).apply {
            setText(R.string.call_assistant_settings)
            setOnClickListener {
                startActivity(Intent(requireContext(), CallAssistantSettingsActivity::class.java))
            }
        }, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        content?.addView(MaterialButton(requireContext()).apply {
            setText(R.string.storage_manager_review)
            setOnClickListener {
                startActivity(Intent(requireContext(), com.jarvis.assistant.storage.StorageManagerActivity::class.java))
            }
        }, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        content?.addView(MaterialButton(requireContext()).apply {
            setText(R.string.voice_identity_register)
            setOnClickListener {
                startActivity(Intent(requireContext(), com.jarvis.assistant.voice.SpeakerIdentityActivity::class.java))
            }
        }, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        return ui.root
    }

    private fun editWakePhrase() {
        val field = EditText(requireContext()).apply {
            setSingleLine()
            hint = "Hey Computer"
            setText(settings.customWakePhrase)
        }
        val dialog = AlertDialog.Builder(requireContext())
            .setTitle(R.string.custom_wake_title)
            .setMessage(R.string.custom_wake_message)
            .setView(field).setPositiveButton(R.string.save, null).setNegativeButton(R.string.cancel, null).show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val phrase = WakePhrase.normalize(field.text.toString())
            if (phrase.isNotEmpty() && !WakePhrase.isValid(phrase)) {
                field.error = getString(R.string.wake_phrase_invalid)
                return@setOnClickListener
            }
            settings.customWakePhrase = phrase.takeUnless { it.equals(WakePhrase.DEFAULT, true) || it.equals("Jarvis", true) }.orEmpty()
            ui.customWake.text = getString(R.string.wake_phrase_value, settings.wakePromptPhrase)
            if (JarvisService.running) {
                requireContext().startService(Intent(requireContext(), JarvisService::class.java).setAction(JarvisService.ACTION_WAKE_SETTINGS))
            }
            dialog.dismiss()
        }
    }

    override fun onResume() {
        super.onResume()
        Kokoro.warmUp(requireContext()) // so Preview responds quickly
        Downloads.listen(onDownload)
        refreshers.forEach { it() }
    }

    override fun onPause() {
        super.onPause()
        Downloads.unlisten(onDownload)
        if (_ui == null) return
        Kokoro.prerender(requireContext(), settings.kokoroSpeaker, settings.voiceSpeed)
        settings.personalNotes = ui.notes.text.toString()
        settings.appTips = ui.appTips.text.toString()
        settings.maxSteps = ui.maxSteps.text.toString().toIntOrNull()?.coerceIn(5, 200) ?: 40
    }

    override fun onDestroyView() {
        super.onDestroyView()
        preview?.stop()
        preview = null
        refreshers.clear()
        _ui = null
    }

    private fun speedText(v: Float) = getString(R.string.voice_speed, v)

    private fun previewVoice() {
        if (!Kokoro.isInstalled(requireContext())) {
            Toast.makeText(requireContext(), getString(R.string.kokoro_not_downloaded), Toast.LENGTH_SHORT).show()
            return
        }
        val voice = KOKORO_VOICES.firstOrNull { it.sid == settings.kokoroSpeaker }?.name ?: "Kokoro"
        ui.previewButton.isEnabled = false
        ui.previewButton.text = getString(R.string.speaking_ellipsis)
        val speaker = preview ?: Speaker(requireContext()).also { preview = it }
        speaker.speak("Good evening. This is the $voice voice. All systems are online and ready when you are.") {
            _ui?.let {
                it.previewButton.isEnabled = true
                it.previewButton.setText(R.string.preview_voice)
                val error = speaker.lastError
                val factor = Kokoro.realTimeFactor?.takeIf { error == null && it > 1.1f }
                it.voiceError.visibility = if (error != null || factor != null) View.VISIBLE else View.GONE
                it.voiceError.text = if (factor != null) {
                    it.root.context.getString(R.string.kokoro_slow, factor)
                } else {
                    it.root.context.getString(R.string.kokoro_problem, error)
                }
            }
        }
    }
}

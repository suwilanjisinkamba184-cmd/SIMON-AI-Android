package com.jarvis.assistant.ui

import android.os.Bundle
import android.view.View
import androidx.core.widget.doAfterTextChanged
import com.jarvis.assistant.ai.Endpoints
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.jarvis.assistant.ApiKind
import com.jarvis.assistant.ModelProfile
import com.jarvis.assistant.PROVIDERS
import com.jarvis.assistant.ProviderPreset
import com.jarvis.assistant.R
import com.jarvis.assistant.Settings
import com.jarvis.assistant.agent.Llm
import com.jarvis.assistant.databinding.ActivityModelEditBinding

/** Add a new model, or edit/delete an existing one. */
class ModelEditActivity : AppCompatActivity() {

    private lateinit var ui: ActivityModelEditBinding
    private lateinit var settings: Settings
    private var existing: ModelProfile? = null
    private var preset: ProviderPreset = PROVIDERS.first()
    private val efforts = listOf("low", "medium", "high", "xhigh", "max")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        ui = ActivityModelEditBinding.inflate(layoutInflater)
        setContentView(ui.root)
        ui.root.padForSystemBars()
        settings = Settings(this)
        existing = intent.getStringExtra(EXTRA_ID)?.let { id -> settings.profiles().firstOrNull { it.id == id } }
        if (existing == null) {
            preset = PROVIDERS.firstOrNull { it.id == intent.getStringExtra(EXTRA_PROVIDER_ID) } ?: PROVIDERS.first()
        }

        ui.pageTitle.text = getString(if (existing == null) R.string.add_model else R.string.edit_model)
        ui.delete.visibility = if (existing == null) View.GONE else View.VISIBLE
        ui.back.setOnClickListener { finish() }
        ui.delete.setOnClickListener { confirmDelete() }
        ui.testButton.setOnClickListener { test() }
        ui.saveButton.setOnClickListener { save() }

        PROVIDERS.forEach { ui.providerChips.addChoice(it.label.substringBefore(" ("), it.id) }
        efforts.forEach { ui.effortChips.addChoice(EFFORTS[it]?.let(::getString) ?: it.replaceFirstChar(Char::uppercase), it) }

        val start = existing
        if (start != null) {
            preset = start.preset
            ui.name.setText(start.name)
            ui.apiKey.setText(start.toConfig().apiKey)
            ui.model.setText(start.model)
            ui.baseUrl.setText(start.toConfig().baseUrl)
            ui.effortChips.select(start.effort)
        } else {
            applyPresetDefaults(preset, previous = null)
            ui.effortChips.select("medium")
        }
        ui.providerChips.select(preset.id)
        showFieldsFor(preset)

        var lastUrl = ui.baseUrl.text.toString()
        ui.baseUrl.doAfterTextChanged {
            val next = it.toString()
            if (!Endpoints.sameOrigin(lastUrl, next)) ui.apiKey.text?.clear()
            lastUrl = next
        }
        ui.providerChips.setOnCheckedStateChangeListener { _, _ ->
            val next = PROVIDERS.firstOrNull { it.id == ui.providerChips.selectedTag } ?: return@setOnCheckedStateChangeListener
            if (next == preset) return@setOnCheckedStateChangeListener
            ui.apiKey.text?.clear()
            applyPresetDefaults(next, previous = preset)
            preset = next
            showFieldsFor(next)
            ui.testResult.visibility = View.GONE
        }
    }

    /** Fill in the new provider's defaults, but keep anything the user typed themselves. */
    private fun applyPresetDefaults(next: ProviderPreset, previous: ProviderPreset?) {
        fun untouched(current: String, oldDefault: String?) = current.isBlank() || current == oldDefault
        if (untouched(ui.name.text.toString(), previous?.label?.substringBefore(" ("))) ui.name.setText(next.label.substringBefore(" ("))
        if (untouched(ui.model.text.toString(), previous?.defaultModel)) ui.model.setText(next.defaultModel)
        ui.baseUrl.setText(next.defaultBaseUrl)
    }

    private fun showFieldsFor(p: ProviderPreset) {
        val local = p.id == "lmstudio"
        // SIMON Local runs inside this app; no separate computer, URL or API key is required.
        ui.baseUrlLayout.visibility = View.GONE
        ui.model.isEnabled = !local
        ui.apiKeyLayout.visibility = if (p.needsKey) View.VISIBLE else View.GONE
        ui.apiKeyLayout.hint = getString(R.string.api_key)
        ui.effortSection.visibility = if (p.kind == ApiKind.ANTHROPIC) View.VISIBLE else View.GONE
        ui.providerHint.text = if (local) "Runs privately on this phone. No separate PC, server address or API key is required."
            else HINTS[p.id]?.let(::getString).orEmpty()
    }

    private fun current(): ModelProfile? {
        ui.apiKeyLayout.error = null
        ui.name.error = null
        val url = if (preset.needsKey || preset.id == "lmstudio") preset.defaultBaseUrl
            else ui.baseUrl.text.toString().trim().ifBlank { preset.defaultBaseUrl }
        if (!Endpoints.secure(url)) {
            ui.baseUrlLayout.error = "Use HTTPS for cloud services or a private LAN address for LM Studio."
            return null
        }
        ui.baseUrlLayout.error = null
        val key = if (preset.needsKey) ui.apiKey.text.toString().trim() else ""
        // SIMON Local uses the model bundled with the phone-resident runtime.
        val model = if (preset.id == "lmstudio") com.jarvis.assistant.runtime.RuntimeConfig.MODEL_NAME
            else ui.model.text.toString().trim()
        if (preset.needsKey && key.isBlank()) { ui.apiKeyLayout.error = getString(R.string.paste_api_key); return null }
        if (model.isBlank()) { ui.model.error = getString(R.string.enter_model_id); return null }
        return ModelProfile(
            id = existing?.id ?: java.util.UUID.randomUUID().toString(),
            name = ui.name.text.toString().trim().ifBlank { preset.label.substringBefore(" (") },
            providerId = preset.id,
            baseUrl = url,
            apiKey = key,
            model = model,
            effort = ui.effortChips.selectedTag ?: "medium",
        )
    }

    private fun test() {
        val profile = current() ?: return
        ui.testButton.isEnabled = false
        ui.testButton.setText(R.string.testing)
        ui.testResult.visibility = View.GONE
        Thread {
            val result = runCatching { Llm.test(profile.toConfig()) }
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                ui.testButton.isEnabled = true
                ui.testButton.setText(R.string.test_connection)
                ui.testResult.visibility = View.VISIBLE
                result.onSuccess {
                    ui.testResult.setTextColor(color(R.color.ok))
                    ui.testResult.text = getString(R.string.test_ok, profile.name, it.take(60))
                }.onFailure {
                    ui.testResult.setTextColor(color(R.color.danger))
                    ui.testResult.text = "✗ ${connectionError(profile, it)}"
                }
            }
        }.start()
    }

    private fun connectionError(profile: ModelProfile, error: Throwable): String {
        val message = error.message.orEmpty()
        return when {
            error is java.net.UnknownHostException ->
                "${profile.name} address not found. Check the server IP and network."
            error is java.net.ConnectException || message.contains("failed to connect", true) ->
                "${profile.name} is not reachable. Make sure the server is running and your phone is on the same Wi-Fi."
            error is java.net.SocketTimeoutException || message.contains("timeout", true) ->
                "${profile.name} took too long to respond. Try again or use a smaller model."
            else -> message.take(300).ifBlank { error.javaClass.simpleName }
        }
    }

    private fun save() {
        val profile = current() ?: return
        settings.saveProfile(profile)
        finish()
    }

    private fun confirmDelete() {
        val profile = existing ?: return
        MaterialAlertDialogBuilder(this)
            .setTitle(getString(R.string.delete_model_title, profile.name))
            .setMessage(R.string.delete_model_message)
            .setNegativeButton(R.string.cancel, null)
            .setPositiveButton(R.string.delete) { _, _ ->
                settings.deleteProfile(profile.id)
                finish()
            }
            .show()
    }

    companion object {
        const val EXTRA_ID = "id"
        const val EXTRA_PROVIDER_ID = "provider_id"
        private val EFFORTS = mapOf(
            "low" to R.string.effort_low, "medium" to R.string.effort_medium, "high" to R.string.effort_high,
            "xhigh" to R.string.effort_xhigh, "max" to R.string.effort_max,
        )
        private val HINTS = mapOf(
            "openai" to R.string.help_openai,
            "lmstudio" to R.string.help_lmstudio,
        )
    }
}

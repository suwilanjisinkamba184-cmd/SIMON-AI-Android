package com.jarvis.assistant.ui

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.fragment.app.Fragment
import com.jarvis.assistant.R
import com.jarvis.assistant.Settings
import com.jarvis.assistant.PROVIDERS
import com.jarvis.assistant.databinding.FragmentModelsBinding
import com.jarvis.assistant.databinding.ItemModelBinding

class ModelsFragment : Fragment() {

    private var _ui: FragmentModelsBinding? = null
    private val ui get() = _ui!!
    private lateinit var settings: Settings

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, state: Bundle?): View {
        _ui = FragmentModelsBinding.inflate(inflater, container, false)
        settings = Settings(requireContext())
        ui.addButton.setOnClickListener {
            val missing = PROVIDERS.firstOrNull { provider -> settings.profiles().none { it.providerId == provider.id } }
            startActivity(Intent(requireContext(), ModelEditActivity::class.java)
                .putExtra(ModelEditActivity.EXTRA_PROVIDER_ID, missing?.id ?: "openai"))
        }
        ui.fallbackSwitch.isChecked = settings.fallbackEnabled
        ui.fallbackSwitch.setOnCheckedChangeListener { _, v -> settings.fallbackEnabled = v }
        return ui.root
    }

    override fun onResume() {
        super.onResume()
        if (_ui != null) render()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _ui = null
    }

    private fun render() {
        val ctx = requireContext()
        val models = settings.modelsInOrder()
        ui.list.removeAllViews()
        ui.empty.visibility = if (models.isEmpty()) View.VISIBLE else View.GONE
        for (profile in models) {
            val row = ItemModelBinding.inflate(layoutInflater, ui.list, true)
            val isOpenAi = profile.providerId == "openai"
            row.name.text = profile.name
            row.badge.text = profile.name.firstOrNull()?.uppercase() ?: "?"
            row.detail.text = "${profile.preset.label} · ${profile.model}"
            row.primaryTag.visibility = View.VISIBLE
            row.primaryTag.setText(if (isOpenAi) R.string.model_role_online else R.string.model_role_local)
            row.star.visibility = View.GONE
            row.card.strokeColor = ctx.color(if (isOpenAi) R.color.accent else R.color.stroke)
            row.card.setOnClickListener {
                startActivity(Intent(ctx, ModelEditActivity::class.java).putExtra(ModelEditActivity.EXTRA_ID, profile.id))
            }
        }
        val missing = PROVIDERS.filterNot { provider -> models.any { it.providerId == provider.id } }
        ui.addButton.visibility = if (missing.isEmpty()) View.GONE else View.VISIBLE
        ui.addButton.text = when {
            models.isEmpty() -> getString(R.string.add_first_model)
            missing.size == 1 -> getString(R.string.add_connection_named, missing.first().label)
            else -> getString(R.string.add_another_model)
        }
    }
}

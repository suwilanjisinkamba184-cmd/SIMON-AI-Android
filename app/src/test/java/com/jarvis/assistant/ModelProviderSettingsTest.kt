package com.jarvis.assistant

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.jarvis.assistant.ai.AiMode
import com.jarvis.assistant.ai.SettingsModelGate
import com.jarvis.assistant.ai.TaskKind
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class ModelProviderSettingsTest {
    private val context: Context = ApplicationProvider.getApplicationContext()

    @Before fun reset() {
        context.getSharedPreferences("jarvis", Context.MODE_PRIVATE).edit().clear().commit()
    }

    @Test fun onlyOpenAiAndLmStudioAreAvailableAndEachHasOneSlot() {
        assertEquals(listOf("openai", "lmstudio"), PROVIDERS.map { it.id })
        val settings = Settings(context)
        val openAi = ModelProfile(name = "OpenAI", providerId = "openai",
            baseUrl = "https://api.openai.com/v1", apiKey = "first-key", model = "gpt-5")
        val local = ModelProfile(name = "LM Studio", providerId = "lmstudio",
            baseUrl = "http://192.168.1.100:1234/v1", apiKey = "", model = "auto")
        settings.saveProfile(openAi)
        settings.saveProfile(local)
        settings.saveProfile(openAi.copy(id = "replacement-openai", apiKey = "replacement-key"))
        assertEquals(2, settings.profiles().size)
        assertEquals("replacement-key", settings.profiles().first { it.providerId == "openai" }.apiKey)
        assertEquals("auto", settings.profiles().first { it.providerId == "lmstudio" }.model)
        assertTrue(settings.fallbackEnabled)
    }

    @Test fun offlineModeKeepsTheLocalLmStudioConnectionAvailable() {
        val settings = Settings(context)
        settings.saveProfile(ModelProfile(name = "OpenAI", providerId = "openai",
            baseUrl = "https://api.openai.com/v1", apiKey = "key", model = "gpt-5"))
        settings.saveProfile(ModelProfile(name = "LM Studio", providerId = "lmstudio",
            baseUrl = "http://192.168.1.100:1234/v1", apiKey = "", model = "auto"))
        settings.aiMode = AiMode.OFFLINE
        settings.fallbackEnabled = false
        val available = SettingsModelGate(settings).plan("hello", TaskKind.CHAT)
        assertEquals(listOf("lmstudio"), available.map { it.providerId })
    }

    @Test fun oldLmStudioHttpsPlaceholderMigratesToHttpAndAutoModel() {
        val old = JSONObject()
            .put("id", "old-local").put("name", "LM Studio").put("provider", "lmstudio")
            .put("base", "https://192.168.1.100:1234/v1").put("key", "")
            .put("model", "local-model")
        context.getSharedPreferences("jarvis", Context.MODE_PRIVATE).edit()
            .putString("profiles", JSONArray().put(old).toString()).commit()
        val profile = Settings(context).profiles().single()
        assertEquals("http://192.168.1.100:1234/v1", profile.baseUrl)
        assertEquals("auto", profile.model)
    }

    @Test fun malformedSavedModelJsonDoesNotCrashSettings() {
        context.getSharedPreferences("jarvis", Context.MODE_PRIVATE).edit()
            .putString("profiles", "not-json").commit()
        assertTrue(Settings(context).profiles().isEmpty())
    }
}

package com.jarvis.assistant

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class SavedModelKeysTest {

    private fun savedByOlderVersion() = JSONObject()
        .put("id", "o").put("name", "OpenAI").put("provider", "openai")
        .put("base", "https://api.openai.com/v1")
        .put("key", "dummy-key").put("model", "gpt-5").put("effort", "medium")

    @Test
    fun aModelSavedBeforeKeysWereBoundKeepsItsKey() {
        // Dropping it made a working Gemini setup answer "Google Gemini has no API key" after the update.
        assertEquals("dummy-key", ModelProfile.fromJson(savedByOlderVersion()).toConfig().apiKey)
    }

    @Test
    fun itsKeyStillNeverGoesToAnotherAddress() {
        val moved = savedByOlderVersion().put("base", "https://other.example/v1")
        assertEquals("", ModelProfile.fromJson(moved).toConfig().apiKey)
    }

    @Test
    fun onlyTheTwoApprovedProvidersAreOffered() {
        assertEquals(listOf("openai", "lmstudio"), PROVIDERS.map { it.id })
    }
}

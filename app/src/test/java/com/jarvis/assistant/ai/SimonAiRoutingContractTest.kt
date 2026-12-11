package com.jarvis.assistant.ai

import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * Contract tests for the two providers SIMON actually ships: OpenAI and the bundled
 * SIMON Local (Qwen) runtime. These tests protect the product's online/offline promise.
 */
class SimonAiRoutingContractTest {
    private val providers = listOf(
        Candidate(id = "openai", local = false),
        Candidate(id = "simon-local-qwen", local = true),
    )

    private fun ids(mode: AiMode, online: Boolean) =
        RoutePolicy.order(providers, mode, online, TaskKind.CHAT, "hello Simon").map { it.id }

    @Test
    fun automaticModePrefersOpenAiAndRetainsLocalFallbackWhenOnline() {
        assertEquals(listOf("openai", "simon-local-qwen"), ids(AiMode.AUTO, online = true))
    }

    @Test
    fun automaticModeUsesOnlyLocalProviderWhenOffline() {
        assertEquals(listOf("simon-local-qwen"), ids(AiMode.AUTO, online = false))
    }

    @Test
    fun offlineModeNeverIncludesCloudProvider() {
        assertEquals(listOf("simon-local-qwen"), ids(AiMode.OFFLINE, online = true))
        assertEquals(emptyList<String>(), RoutePolicy.order(
            listOf(Candidate("openai", local = false)),
            AiMode.OFFLINE,
            online = true,
            TaskKind.CHAT,
            "hello Simon",
        ).map { it.id })
    }

    @Test
    fun onlineModeUsesLocalRuntimeWhenInternetIsUnavailable() {
        assertEquals(listOf("simon-local-qwen"), ids(AiMode.ONLINE, online = false))
    }
}

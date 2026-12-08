package com.jarvis.assistant.agent

import com.jarvis.assistant.ApiKind
import com.jarvis.assistant.ProviderConfig
import com.jarvis.assistant.ProviderPreset
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class LmStudioConnectionTest {
    @Test fun connectionTestDiscoversLoadedModelWithoutRequiringToolCalling() {
        val server = MockWebServer()
        server.enqueue(MockResponse().setBody("""{"data":[{"id":"qwen2.5-3b-instruct"}]}"""))
        server.enqueue(MockResponse().setBody("""{"choices":[{"message":{"role":"assistant","content":"OK"},"finish_reason":"stop"}]}"""))
        server.start()
        try {
            val base = server.url("/v1").toString().trimEnd('/')
            val preset = ProviderPreset("lmstudio", "LM Studio", ApiKind.OPENAI_COMPATIBLE, base, "auto", false)
            val config = ProviderConfig(preset, base, "", "auto", "")
            assertEquals("OK", Llm.test(config))
            val modelsRequest = server.takeRequest()
            assertEquals("GET", modelsRequest.method)
            assertEquals("/v1/models", modelsRequest.path)
            val chatRequest = server.takeRequest()
            assertEquals("POST", chatRequest.method)
            assertEquals("/v1/chat/completions", chatRequest.path)
            assertTrue(chatRequest.body.readUtf8().contains("qwen2.5-3b-instruct"))
        } finally {
            server.shutdown()
        }
    }
}

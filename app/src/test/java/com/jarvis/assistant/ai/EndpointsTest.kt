package com.jarvis.assistant.ai

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EndpointsTest {
    @Test fun publicCloudRequiresHttps() {
        assertTrue(Endpoints.secure("https://api.openai.com/v1"))
        assertFalse(Endpoints.secure("http://api.openai.com/v1"))
        assertFalse(Endpoints.secure("http://8.8.8.8:1234/v1"))
    }

    @Test fun privateLanAndLoopbackMayUseHttp() {
        assertTrue(Endpoints.secure("http://192.168.1.100:1234/v1"))
        assertTrue(Endpoints.secure("http://10.0.0.12:1234/v1"))
        assertTrue(Endpoints.secure("http://172.16.0.8:1234/v1"))
        assertTrue(Endpoints.secure("http://localhost:1234/v1"))
        assertTrue(Endpoints.secure("http://127.0.0.1:1234/v1"))
        assertTrue(Endpoints.secure("http://simon-pc.local:1234/v1"))
    }

    @Test fun credentialsAndQueryStringsAreRejected() {
        assertFalse(Endpoints.secure("http://user:pass@192.168.1.100:1234/v1"))
        assertFalse(Endpoints.secure("http://192.168.1.100:1234/v1?token=secret"))
    }
}

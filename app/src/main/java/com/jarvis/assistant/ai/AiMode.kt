package com.jarvis.assistant.ai

/** How Jarvis chooses between the on-phone model and cloud providers. Simple phone actions never depend on this. */
enum class AiMode {
    /** Prefer OpenAI online and use the bundled SIMON Local on-device model as fallback. */
    AUTO,

    /** Prefer OpenAI when the internet works; the bundled SIMON Local model is the fallback. */
    ONLINE,

    /** Only the bundled SIMON Local model on this phone. Cloud requests are not made. */
    OFFLINE;

    companion object {
        fun parse(value: String?): AiMode = entries.firstOrNull { it.name.equals(value, ignoreCase = true) } ?: AUTO
    }
}

enum class TaskKind { CHAT, AGENT }

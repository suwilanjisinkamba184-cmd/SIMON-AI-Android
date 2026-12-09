package com.jarvis.assistant.ai

/** How Jarvis chooses between the on-phone model and cloud providers. Simple phone actions never depend on this. */
enum class AiMode {
    /** Prefer OpenAI online and use the configured LM Studio local-network server as fallback. */
    AUTO,

    /** Prefer OpenAI when the internet works; LM Studio is the fallback. */
    ONLINE,

    /** Only the configured local-network model (LM Studio). Cloud requests are not made. */
    OFFLINE;

    companion object {
        fun parse(value: String?): AiMode = entries.firstOrNull { it.name.equals(value, ignoreCase = true) } ?: AUTO
    }
}

enum class TaskKind { CHAT, AGENT }

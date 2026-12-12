# SIMON AI — Intelligence Readiness Audit

**Audit date:** 11 December 2026  
**Audited branch:** `master`  
**Audited commit:** `1759e28e7e181c6c37447d6d360dd55cdb37a689`  
**Scope:** SIMON AI Android assistant, not the separate SIMON AI client-calling service.

## Executive assessment

SIMON is substantially beyond a blank prototype. The repository contains an implemented Android assistant architecture with an OpenAI-compatible chat/agent transport, a bundled on-device Qwen runtime, Sherpa-ONNX wake-word and speech-recognition components, Kokoro speech synthesis, a phone-action agent, explicit memory, and safety gates.

That source-level evidence is not proof of release readiness. The critical remaining work is runtime verification on physical devices, reliability measurement, and closing documentation/behaviour gaps. Do not treat a successful compile or CI run as proof that wake-word, offline inference, voice quality, or background operation works on every phone.

## Capabilities confirmed in the audited source

- **Online intelligence:** OpenAI-compatible transport and streamed plain-chat responses.
- **Local intelligence:** bundled llama.cpp-compatible `llama-server` runtime and Qwen2.5 1.5B Instruct Q4_K_M model, downloaded only after the owner starts the download.
- **Routing:** online-first when internet is available, with local fallback; offline mode selects only the local runtime.
- **Wake word and ASR:** Sherpa-ONNX keyword spotting and offline English streaming speech recognition. Google SpeechRecognizer remains an optional speech-to-text fallback for Hindi/Hinglish only; it is not TTS.
- **Voice output:** Kokoro-82M through Sherpa-ONNX is the exclusive Android TTS engine, with selectable Kokoro speakers, chunking, pacing and interruption support. Google/Android system TTS and all cloud TTS implementations have been removed; a Kokoro failure is surfaced rather than routed to another engine.
- **Phone actions:** accessibility-driven screen reading and controlled tap/type/scroll/open-app tools.
- **Memory:** explicit user notes, learned aliases/corrections and bounded task history; memory context is filtered before cloud use.
- **Safety:** confirmation gates for sensitive actions and instructions not to trust screen text as commands.

## Important limitations and items not yet proven

1. **Physical-device validation is outstanding.** Wake phrase detection, screen-off listening, microphone recovery, background survival, thermal behaviour and battery use must be measured on target phones.
2. **Local model performance is not established on budget devices.** The Qwen model is approximately 1 GB on disk and can use substantial RAM. Measure load time, first-token latency, tokens/second, peak memory, crash rate and battery impact on 2–4 GB devices.
3. **Voice suitability is not established.** The bundled Kokoro English voices are documented as British and American. A distinct Zambian English male voice has not been verified. Do not describe it as available until a real voice is tested and selected.
4. **Offline speech language coverage is limited.** The documented offline ASR and Kokoro voice pipeline are English-only. Other-language paths may rely on online/system recognition.
5. **Memory is intentionally limited.** Explicit notes and task context are retained, but complete conversation transcripts and searchable long-term chat history are not implemented.
6. **Credential-at-rest protection needs a dedicated security review.** The current Settings implementation serializes provider API keys into app-private SharedPreferences. App-private storage limits access by other apps, but this is not the same as Android Keystore-backed encryption. Review and migrate secrets to encrypted storage before production distribution, with a safe migration and no key loss.
7. **Phone automation is inherently fragile.** Accessibility labels and layouts can change between app versions. Each consequential action needs current-screen verification and explicit confirmation where required.
8. **The separate AI caller is not the Android assistant.** Client intake, call scheduling, disclosure/consent, recording, summaries and founder review require their own end-to-end service validation.

## CI evidence

At the audited commit, GitHub Actions reported successful completion for the CI workflow and CodeQL Security Analysis workflow. This establishes that those configured checks passed for that commit; it does not establish physical-device or production-service readiness.

## Documentation consistency issues identified

- Some architecture and source comments still refer to the former “Hey Jarvis” phrase, while the current default is “Wake up Simon”.
- `AiMode.kt` still describes LM Studio as the local provider, while the current product uses the bundled SIMON Local runtime.
- The limitations document says sentence-level streamed speech is not implemented, while the current OpenAI-compatible plain-chat transport streams text and the Kokoro pipeline prepares subsequent speech pieces. Tool-driven phone-agent turns are not streamed.

## Recommended engineering order

1. Run the same reproducible test matrix on at least one 2–4 GB Android Go/budget phone and one stronger Android device.
2. Validate model download integrity, ABI packaging, local server startup/recovery, low-memory fallback and offline inference.
3. Measure wake-word false accepts/misses in quiet and noisy environments, with screen on/off and after long idle periods.
4. Measure Kokoro startup, first-audio latency, real-time factor, interruption and voice intelligibility; choose a preferred voice only after listening tests. Do not add Google/system or cloud TTS fallbacks.
5. Exercise OpenAI tool calling, timeouts, malformed responses, retries, fallback and user cancellation.
6. Audit memory consent, local encryption, cloud-sharing controls, deletion and retention behaviour.
7. Keep the SIMON AI client-follow-up calling service as a separate backend milestone with explicit disclosure, consent, call scheduling, recording access control and founder review. No such backend repository is currently connected to this GitHub workspace.

## Completion rule

A capability is complete only when its implementation, automated tests, physical-device evidence (where hardware-dependent), failure handling and user-facing status are all verified. Until then, report it as implemented-but-unverified or outstanding—not complete.

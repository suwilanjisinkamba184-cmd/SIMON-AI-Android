# SIMON AI — Approved Product Requirements

## Product identity and personality
- Product name: SIMON AI.
- SIMON is a personal phone operator, not only a chatbot.
- Personality: JARVIS-style — intelligent, professional, composed, observant, concise, naturally conversational and quietly proactive.
- SIMON must not claim an action succeeded until the app or device confirms it.
- SIMON is independent from HTE Universe.

## Voice and speech
- Wake phrase: "Wake up Simon".
- Local speech recognition and wake-word detection should work offline where supported.
- Selected voice: a natural African male English voice, selected by the owner, is the required primary SIMON voice. The current Kokoro presets are British/American and do not satisfy this requirement. Do not treat Kokoro Lewis or George as approved and do not silently substitute them. Keep the approved voice available offline even when online services are used for reasoning or network tasks.
- Use a verified offline TTS engine/model that actually contains the selected African male English voice. Kokoro via sherpa-onnx is acceptable only if that exact voice pack is supplied and validated. Do not use Android/Google system TextToSpeech as a primary engine or fallback.
- Optional non-Google cloud speech may be used only when explicitly configured and only when a verified African male English voice profile preserves the selected identity; never switch voices silently. If a matching cloud voice is unavailable, continue using the approved local African voice.
- If the approved offline African voice pack is missing or fails, surface a clear readiness error; do not silently switch to a British/American preset or system TTS.
- Support barge-in/interruption and short follow-up conversations.
- Voice recognition should use available echo cancellation, noise suppression and microphone gain controls where supported by the device. Measure performance in real environments; do not promise perfect recognition in all noise.

## Platform and performance
- Android 10 (API 29)+.
- Target Android Go and 2 GB, 3 GB and 4 GB RAM devices; performance claims require physical-device benchmarks.
- Offline-first local models, local memory, routines and reminders.
- Background wake-word operation only when explicitly enabled, with a visible foreground-service notification and required microphone permissions.
- Respect Android background-start, battery and microphone restrictions. Force-stop requires the user to reopen the app.
- Restore user-enabled routines/reminders after reboot where Android permits.

## AI model architecture
- Keep the owner-facing model choices to two: OpenAI and SIMON Local.
- OpenAI is the online provider. SIMON Local is the single on-device local provider and fallback.
- SIMON selects the provider automatically; do not ask the owner to choose a provider for each conversation.
- SIMON Local runs the bundled llama.cpp-compatible runtime inside the Android app. The model file, private data and runtime socket stay in app-private internal storage; no separate computer, Termux installation, LAN server or rented server is required.
- The Qwen2.5 1.5B Instruct Q4_K_M model is approximately 1 GB. Download requires an explicit owner action; mobile-data download is separately opt-in. Do not auto-download a large model.
- Start the local runtime on demand and unload it after inactivity or memory pressure. Use a small worker-thread count and benchmark on 2–4 GB devices before claiming performance.
- Use HTTPS for cloud endpoints. Bind local inference to the app-private loopback socket and never expose it to the LAN.
- Offline mode may use only the bundled phone-local runtime. It must not connect to saved cloud or external LAN endpoints.
- A basic connection test must not require function calling. Phone-control automation separately requires a model that supports compatible tool/function calling.
- Do not add a third language model provider. Speech recognition, text-to-speech and speaker-embedding models are speech components, not additional LLM providers.

## Connectivity and actions
- Automatic per-task online/offline routing; no manual whole-app mode switching for ordinary tasks.
- Remember the user's explicit permission to reconnect for approved online tasks; provide a clear revoke control.
- Offline tasks should not trigger a network connection.
- Confirm separately before sending messages, publishing content, purchases, deleting data, placing calls or other sensitive actions.
- Distinguish drafting from sending.
- Use official APIs, Android intents, notifications and accessibility only where supported and permitted by the target app.

## Phone application access
- Support installed apps such as WhatsApp, TikTok, YouTube, Gmail, Calendar and Spotify through available integrations.
- Accessibility automation must be transparent, permission-gated and limited to user-authorised actions.
- Do not promise unrestricted access to every app or bypass app security, device lock or platform policy.

## Call Assistant (call-control foundation present; unattended answering disabled)
- Ask the owner whether SIMON should answer each incoming call whenever the owner is available to respond.
- If the owner has explicitly enabled unattended answering, SIMON may answer after a configurable no-response timeout when the owner is asleep, busy or unavailable, subject to the owner's configured schedule/contact rules.
- SIMON must disclose that it is an AI assistant and must never impersonate the owner.
- It should speak on the owner's behalf within approved boundaries: greet the caller, explain the owner is unavailable, ask the caller's name and reason, take a message, offer a callback and notify the owner.
- Never invent the owner's consent, commitments, location or availability. Do not negotiate, disclose private information or make promises outside configured permissions.
- Provide a reliable way to return to an ongoing call and handle waiting/multiple calls.
- No call recording by default. Any later recording feature requires explicit consent and applicable legal review.
- Android Telecom, RoleManager ROLE_DIALER, InCallService, audio routing, ringtone handling and OEM/carrier constraints require implementation and physical-device testing. Public Android APIs do not guarantee generated speech can be injected into every cellular-call uplink.
- Current PR contains call management, manual answer/reject/end controls, an ongoing-call return notification and speaker routing. Automatic answering is deliberately disabled until AI disclosure and a supported caller-audio conversation are implemented. The app is not yet a verified full conversational AI call assistant.

## UI/UX direction
- Premium dark visual identity: near-black surfaces, metallic gold #C5A45A, silver #BFC3C7, white and restrained grey.
- Inter typography, accessible contrast, clear hierarchy, consistent spacing and touch targets.
- Provide clear assistant state, microphone status, background service status, current model/voice, quick actions and recent task history.
- Dedicated access to Home, Conversations/History, Routines, Call Assistant, Models and Settings.
- Settings must expose voice audition, connectivity permission, background listening, privacy, permissions, battery optimisation and diagnostics.
- Motion should be subtle and performant on entry-level devices.

## Development and quality
- Kotlin remains the primary language; reuse Java components where useful and licence-compatible.
- Preserve upstream MIT attribution and notices.
- Run unit tests, lint, debug builds and release builds where signing configuration is available.
- Add static analysis, dependency/security scanning, secret detection and coverage reporting.
- Never commit API keys, signing keys or private call data.


## Expanded assistant roadmap
The combined owner requirements and recommended capabilities are maintained in `SIMON_COMPLETE_PRODUCT_ROADMAP.md`. This includes emergency contacts and escalation, online/offline location, camera-based accessibility, personal memory, secretary functions, device controls, offline documents, African language support, productivity tools, low-memory operation and diagnostics. These are roadmap commitments, not claims that the current build already implements them.


## Phone storage and recording review
- Use the phone's internal app-private storage for SIMON memory, local model files, logs and encrypted voice profiles. Do not require a separate storage server.
- Add a Storage Manager showing internal storage use/free space and a reviewable inventory of audio and video media.
- Warn when storage is low. The owner must choose items and approve Android's deletion confirmation; never automatically delete recordings, memories or personal files.

## Speaker identity
- Support opt-in local speaker identification using an on-device speaker-embedding model.
- The owner may enroll their own voice and may add other named speakers only after they have consented.
- Match only against enrolled profiles; otherwise report "Unknown speaker". Never infer a stranger's name from their voice.
- Encrypt voice embeddings at rest with an Android Keystore key and provide profile removal.
- Voice identification is not a security credential and must not unlock the phone or authorise sensitive actions.
- Distinguish single-speaker identification from multi-speaker diarization; overlapping/multi-speaker recordings require a separate diarization pipeline and device validation.

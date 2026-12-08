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
- Local speech output: Kokoro via sherpa-onnx. Do not use Android/Google system TextToSpeech as a primary engine or fallback.
- George and Lewis are the initial British male Kokoro voices to audition before choosing a default.
- Optional non-Google cloud speech providers may be selected explicitly. When cloud speech fails, fall back to local Kokoro.
- If Kokoro is unavailable or fails, surface a clear error; do not silently switch to system TTS.
- Support barge-in/interruption and short follow-up conversations.
- Voice recognition should use available echo cancellation, noise suppression and microphone gain controls where supported by the device. Measure performance in real environments; do not promise perfect recognition in all noise.

## Platform and performance
- Android 10 (API 29)+.
- Target Android Go and 2 GB, 3 GB and 4 GB RAM devices; performance claims require physical-device benchmarks.
- Offline-first local models, local memory, routines and reminders.
- Background wake-word operation only when explicitly enabled, with a visible foreground-service notification and required microphone permissions.
- Respect Android background-start, battery and microphone restrictions. Force-stop requires the user to reopen the app.
- Restore user-enabled routines/reminders after reboot where Android permits.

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

## Call Assistant (planned; not yet implemented)
- User may enable automatic answering under explicit rules, such as sleep schedule, busy schedule, selected contacts or manual activation.
- SIMON must identify itself as an AI assistant and must never pretend to be the user.
- It may greet callers, ask their reason for calling, capture a message, notify the user and offer a callback.
- Live handover to the user is supported only where the handset and carrier permit it.
- No call recording by default. Any later recording feature requires explicit consent and applicable legal review.
- Investigate Android Telecom APIs, RoleManager ROLE_DIALER and InCallService. A proper dialer role and physical-device/carrier testing may be required for answering and two-way call audio.
- Do not represent this feature as complete until incoming/outgoing call tests pass on supported devices.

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

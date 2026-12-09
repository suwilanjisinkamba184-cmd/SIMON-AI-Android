# SIMON AI — Operator Upgrade Plan

## Product direction
SIMON AI is a personal phone operator, not only a conversational chatbot. Preserve the existing Kotlin Android foundation and reuse the upstream JARVIS MIT-licensed implementation where it is sound. Keep SIMON independent from HTE Universe.

## Approved baseline
- Android 10 (API 29)+; optimise and measure on 2 GB, 3 GB and 4 GB devices.
- Wake phrase: "Wake up Simon".
- JARVIS-style personality: composed, professional, concise, observant and naturally conversational.
- Offline-first local speech recognition, wake-word detection, local memory and Kokoro speech.
- Kokoro is the only local speech engine. Do not use Android/Google system TTS as a fallback.
- Approved primary voice: Kokoro Lewis, a British male voice. Preserve this voice identity online and offline; prefer local Kokoro synthesis even while online services are used. Do not silently switch to another voice or use Android/Google system TTS.
- Background listening only while the user has enabled it, with a visible foreground-service notification and explicit microphone permission.
- Automatic per-task online/offline routing. Remember the user's internet permission; ask before first use or after revocation. Still require a separate confirmation before sending messages, publishing, purchases, deleting data or other sensitive actions.
- Do not claim an operation succeeded until the relevant Android app/service confirms it.

## JARVIS components to preserve and improve
- VoiceInput, WakePhrase, local sherpa-onnx ASR and microphone processing.
- Kokoro, AudioOut, SpeechChunks, SpeechPacer and SentenceChunker.
- JarvisService, BootReceiver and notification controls.
- JarvisAccessibilityService and ScreenReader, with clear user-facing permission explanations.
- PhoneAgent, FastCommandRouter, SensitiveActions and provider routing.
- Routines, memory, task history, crash reporting, app tips and share-to-assistant.
- Existing tests and CI workflows.

## Call Assistant — foundation present; full conversational capability still requires implementation
SIMON may answer eligible incoming calls when the user explicitly enables Call Assistant and configures availability (for example, sleep schedule, busy schedule or manual activation).
- Identify itself honestly as the user's AI assistant; never impersonate the user.
- Use a clear greeting and disclose that the caller is speaking with an AI assistant.
- Collect caller name, reason for calling and a callback message.
- Notify the user and preserve a concise call summary.
- Offer transfer/handover to the user only where the device and carrier support it.
- Default to allowlisted contacts or user-defined rules; provide a visible disable switch and audit history.
- Do not record or retain call audio by default. If recording is later added, require explicit consent and comply with local law.
- Technical route: investigate Android Telecom APIs, RoleManager ROLE_DIALER, InCallService, call audio routing and OEM/carrier constraints. Do not claim generic background apps can answer and inject audio into every cellular call.
- This feature requires a dedicated implementation and physical-device testing. It is not considered implemented merely by adding permissions.

## UI/UX direction
- Premium dark interface: near-black surfaces, metallic gold #C5A45A, silver #BFC3C7, restrained white/grey typography.
- Inter typography, clear hierarchy, accessible contrast, responsive layouts and touch targets.
- Home: assistant status, wake phrase, large talk control, active listening/work state, quick actions and recent task.
- Dedicated sections: Home, Conversations/History, Routines, Call Assistant, Models and Settings.
- Settings: voice audition, offline/online permission, background listening, permissions, privacy, battery optimisation and diagnostics.
- Motion must be subtle and avoid unnecessary CPU/GPU load on entry-level phones.

## Professional engineering gates
- Run unit tests, Android lint, debug build and release build where signing secrets are available.
- Add static analysis, dependency vulnerability checks, secret scanning and coverage reporting.
- Require review of accessibility, permission, privacy and call-handling changes.
- Test background service and call workflows on physical Android 10+ devices, including an Android Go/low-memory device.
- Never commit API keys, signing keys, personal call data or secrets.


## Complete combined roadmap
See `SIMON_COMPLETE_PRODUCT_ROADMAP.md` for the complete owner-approved feature scope, including call answering on permission/no-response rules, emergency contact escalation, online/offline location, camera-based visual assistance, memory, secretary functions, device controls, offline documents, African language support, productivity tools, low-memory operation and diagnostics. The roadmap separates planned work from verified implementation.

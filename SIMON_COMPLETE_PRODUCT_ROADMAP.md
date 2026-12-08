# SIMON AI — Complete Combined Product Roadmap

**Status:** Approved product direction; phased roadmap, not a statement that every feature is already implemented.  
**Platform:** Android 10 (API 29)+.  
**Primary target:** Budget and Android Go devices with 2–4 GB RAM.  
**Product identity:** SIMON AI, an offline-first personal phone operator and accessibility companion.

## 1. Product vision

SIMON AI should act as a dependable personal assistant that can speak naturally, work offline, use online services when needed and explicitly authorised, help manage the phone, assist with calls, support personal safety and make everyday tasks more accessible. It is not merely a chatbot.

Personality: composed, intelligent, professional, observant, concise, naturally conversational and quietly proactive. SIMON must be honest about what it can access, what it has detected and whether an action actually succeeded.

## 2. Voice identity and conversation

- **Approved primary voice: Kokoro Lewis**, British male voice, calm, deep, clear, measured and conversational with a JARVIS-like delivery.
- The selected voice identity must remain available in both online and offline operation. Prefer local Kokoro synthesis for spoken responses even when online AI or internet services are being used.
- If an online speech provider is explicitly enabled, it must use a verified compatible voice profile; never silently switch to a different voice. If an equivalent profile is unavailable, keep using Kokoro Lewis locally.
- Kokoro via sherpa-onnx is the local speech engine. Do not use Android or Google system TextToSpeech as a primary engine or fallback.
- Wake phrase: **“Wake up Simon.”**
- Local wake-word detection, speech recognition and speech output should work offline where supported.
- Support interruption/barge-in, follow-up questions, natural turn-taking, clear listening/speaking states and noise handling (echo cancellation, noise suppression and automatic microphone gain where device hardware supports them).
- Distinguish SIMON's own audio from the owner's speech to reduce self-triggering.
- Provide a voice test and model readiness indicator. If the local voice model is missing or fails, explain the problem instead of pretending speech played.

## 3. Automatic online/offline operation

- Route each task according to its needs; do not require the owner to switch the entire application between online and offline modes.
- Keep offline-capable tasks local: wake word, local speech, reminders, routines, local memory, calculations, downloaded documents and available on-device AI.
- Use the internet only for tasks that genuinely require it, such as current information, online AI, cloud services, messaging integrations or web content.
- Remember the owner's explicit internet permission for approved online tasks and provide a clear revoke control.
- Do not connect for offline tasks or upload private data silently.
- Queue permitted tasks when offline and resume them when connectivity returns. Ask again before sensitive external actions.
- Drafting and sending are separate actions. Confirm before sending messages, publishing, purchases, deleting data, placing calls or sharing private information.

### Two-provider AI configuration
- The owner-facing model setup is limited to OpenAI and LM Studio.
- OpenAI is preferred when internet access is available; LM Studio is used on the trusted local network and as the configured fallback.
- Provider selection is automatic and should not require per-chat model switching.
- LM Studio runs on a separate computer/server and is not the same as a fully offline on-phone LLM. It is reachable without internet only while the phone can still reach that computer over the local network.
- Keep the embedded phone LLM disabled by default on 2–4 GB devices; do not download or load a third large model automatically.
- Use HTTPS for cloud connections and allow HTTP only for validated private LAN/loopback endpoints.

## 4. Intelligent Call Assistant

### Owner-present call handling
- When a call arrives and the owner is available, SIMON asks whether it should answer before taking the call.
- Provide clear Answer, Decline and Ignore controls, including on the lock screen without bypassing device authentication.
- Do not answer simply because a notification was seen.

### Owner asleep or unavailable
- The owner can explicitly enable unattended answering and configure schedules, trusted contacts, timeout and exceptions.
- If the owner is asleep, busy or does not respond within the configured timeout, SIMON may answer only under those pre-authorised rules.
- Auto-answer must be off by default until the owner configures it.
- SIMON must disclose that it is an AI assistant and must never impersonate the owner.
- It may speak on the owner's behalf within defined boundaries: greet the caller, explain that the owner is unavailable, ask the caller's name and reason, take a message, offer a callback and notify the owner.
- It must not invent the owner's consent, make commitments, reveal private details, negotiate or claim the owner approved something.
- Support return-to-call controls, call waiting and multiple-call handling.
- No call recording by default. Any future recording requires explicit consent and legal review.

### Engineering limitation and acceptance gate
- Build on Android Telecom, RoleManager/ROLE_DIALER and InCallService where appropriate.
- Test ringtone handling, lock-screen presentation, notification return-to-call, answer/reject/end, speaker routing and multiple calls.
- Ordinary Android apps are not universally permitted to inject generated speech into every cellular-call microphone uplink. Prove two-way AI speech on each supported device/carrier before advertising it as working. If cellular uplink injection is unavailable, provide a truthful alternative such as call screening/message capture where supported.

## 5. Emergency contact and personal safety

- Provide an owner-configured primary emergency contact number, optional secondary contact and relationship/label.
- Include a direct SOS voice command and an easy manual emergency action.
- Support owner-configured check-in reminders and missed-check-in escalation.
- Investigate device-supported fall or impact signals and user-triggered emergency phrases. Treat sensor/camera signals as possible emergencies, not medical diagnoses.
- When a possible emergency is detected, alert the owner and request confirmation when they can respond.
- If the owner has explicitly configured an unattended emergency procedure, follow only that narrow procedure after its defined trigger and timeout.
- Notify the designated contact with a concise alert and location only when the required permissions and configured policy allow it.
- Record the trigger, time, confidence and actions taken in a privacy-protected event history.
- Avoid false claims, repeated alerts and emergency escalation from a single uncertain observation.
- Do not silently contact emergency services or contacts without an owner-approved policy.

## 6. Location awareness — online and offline

- Request location permission transparently and provide clear controls for foreground/background access.
- **Offline:** use device GNSS/GPS to obtain coordinates when satellite reception is available; provide last known location and timestamp when a fresh fix is unavailable.
- **Online:** use available network-assisted location and online maps/search when permitted.
- Support spoken location queries, navigation handoff, saved safe places and location sharing with authorised contacts.
- Allow the owner to share location during an SOS or configured emergency event.
- Explain that offline coordinates do not guarantee offline street names, map tiles, routing or traffic. Those require downloaded map data or online services.
- Minimise location retention and expose location history/sharing controls.

## 7. Camera-based visual assistance and accessibility

- Add an opt-in Visual Assistance mode designed especially for blind and visually impaired users.
- With the camera active, describe the visible scene, common objects, signs, labels and nearby points of interest.
- Read printed text and documents using OCR and speak the result using Kokoro Lewis.
- Support object identification, colour/shape descriptions and user-requested visual explanations.
- Explore obstacle and doorway descriptions, but clearly communicate uncertainty and avoid claiming safety-critical obstacle detection unless validated.
- Provide voice-first operation, large accessible controls, screen-reader compatibility, haptic feedback and simple spoken guidance.
- Show a clear camera-active indicator; never capture or transmit images without permission and a clear user action.
- Camera guidance is supplementary and must not replace a cane, guide dog or established mobility support.

## 8. Personal memory and context

- Remember owner-approved preferences, recurring instructions, important dates and useful conversation context.
- Recall previous tasks and allow follow-up instructions without repeating context.
- Provide inspect, edit, pause and delete controls for stored memories.
- Keep private memory local by default where feasible; explain when a task requires cloud processing.
- Do not infer sensitive facts or retain private call content without explicit permission.

## 9. Personal secretary and routines

- Read selected notifications aloud and summarise missed calls/messages where Android permissions allow.
- Manage alarms, reminders, recurring routines and calendar events.
- Provide optional morning briefings, daily schedules and evening summaries.
- Prepare messages and emails for review; sending always remains a separate confirmed action.
- Restore permitted reminders/routines after reboot where Android allows.
- Include a persistent task history with clear success, failure and pending states.

## 10. Phone and device control

- Open supported applications by voice: WhatsApp, TikTok, YouTube, Gmail, Calendar, Spotify and other installed apps.
- Use official APIs, Android intents, notification access and accessibility services only where supported and permitted.
- Offer supported controls for flashlight, volume, media playback, Bluetooth/Wi-Fi settings and device settings; do not promise controls Android restricts.
- Provide transparent permission explanations and a one-place permissions dashboard.
- Never bypass device lock, app security, payment approval or another app's access controls.

## 11. Offline knowledge and file assistant

- Search owner-selected files stored on the phone.
- Read PDFs, text documents and supported document formats aloud.
- Perform calculations and common utility tasks offline.
- Translate supported languages locally when suitable models are installed.
- Provide on-device question answering using a downloadable model sized for the device.
- Clearly label when an answer comes from local files, an on-device model or an online source.

## 12. African language support

- Prioritise reliable English speech interaction, then evaluate Bemba, Nyanja/Chichewa, Tonga and other requested African languages.
- Add speech recognition, translation and speech output only when suitable models and voices are available and tested.
- Do not claim a language is supported based only on text translation; test speech recognition and spoken output independently.

## 13. Productivity and developer assistance

- Draft and summarise documents, notes, reports and emails.
- Explain code, help debug programming errors and generate code snippets when online or with a capable local model.
- Summarise web pages and current information only when online access is authorised.
- Manage downloads and help locate owner-selected files.
- Require review before code is executed, files are overwritten or external changes are made.

## 14. Low-memory and battery-aware operation

- Target Android Go and 2 GB, 3 GB and 4 GB devices as well as newer phones.
- Load large models on demand and unload idle models safely.
- Avoid running local LLM, ASR and TTS models simultaneously when memory is constrained.
- Use quantised models, bounded caches, audio chunking and battery-aware scheduling.
- Offer a lightweight mode that prioritises wake word, basic commands, reminders and voice over large-model features.
- Background listening is opt-in, uses a visible foreground-service notification and follows Android microphone/battery restrictions. Force-stop requires the owner to reopen the app.

## 15. Diagnostics, reliability and security

- Detect unavailable models, microphone failures, permission loss, network errors, service crashes and storage shortages.
- Provide understandable recovery steps and a privacy-respecting diagnostic report.
- Use crash recovery and safe task resumption without duplicating sensitive actions.
- Encrypt sensitive local data where appropriate; protect API credentials and never commit keys or signing material.
- Use least-privilege permissions, clear indicators and owner-controlled retention.
- Confirm success only after the relevant app, Android service or remote endpoint confirms it.

## 16. Interface and experience

- Premium dark visual identity: near-black surfaces, metallic gold #C5A45A, silver #BFC3C7, white and restrained grey.
- Inter typography, accessible contrast, clear hierarchy, large touch targets and responsive layouts.
- Main areas: Home, Conversations/History, Routines, Call Assistant, Safety, Visual Assistance, Models and Settings.
- Home should show assistant readiness, selected voice, online/offline state, microphone state, quick actions and recent task.
- Settings should expose voice audition/readiness, network permission, background listening, emergency contacts, call-answer rules, location, camera, privacy, storage, battery and diagnostics.
- Motion must remain subtle and performant on entry-level devices.

## 17. Delivery phases and release gates

### Phase 0 — Stabilise current application
- Resolve the failing CI test and all valid high-priority review findings.
- Verify unit tests, lint, debug build, CodeQL and release build where signing is available.
- Correct current voice routing and preserve Lewis identity.
- Complete call-management foundations and accurate UI/status wording.
- Test on physical Android 10+ devices, including a low-memory device.

### Phase 1 — Core assistant
- Reliable wake phrase, local ASR/TTS, Lewis voice online/offline, interruption, task routing, local memory and routines.
- Background service, battery controls, diagnostics and privacy controls.

### Phase 2 — Call Assistant
- Ask-before-answer flow, pre-authorised unattended answering, AI disclosure, message-taking and call return controls.
- Verify actual two-way call audio capability on supported handsets/carriers before enabling conversational call mode.

### Phase 3 — Safety and location
- Emergency contacts, SOS, check-ins, configured escalation and online/offline location.
- Validate permission handling, GPS accuracy, false-positive controls and emergency workflows.

### Phase 4 — Visual accessibility
- Camera-based scene descriptions, OCR, object descriptions and accessible voice-first interface.
- Test with blind and visually impaired users; never market unvalidated obstacle avoidance as a safety guarantee.

### Phase 5 — Personal assistant expansion
- Notifications, secretary, device controls, offline documents, productivity, African language support and smart-home integrations where supported.

### Phase 6 — Optimisation and release
- Memory/battery benchmarks, accessibility audit, privacy/security review, crash testing, OEM compatibility and staged release.

## 18. Definition of done

A feature is complete only when its implementation exists, automated checks pass, permissions and failure states are handled, and the feature has been tested on supported physical devices. Roadmap text, UI mockups, permissions or a successful debug compile alone do not prove a feature works.

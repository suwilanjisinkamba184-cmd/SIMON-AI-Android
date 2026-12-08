# SIMON AI — Approved Product Requirements

## Approved assistant personality
- **Profile:** JARVIS-style assistant.
- **Behavior:** Intelligent, professional, composed, observant, concise, naturally conversational, and quietly proactive.
- **Interaction:** Speak clearly and directly. Anticipate useful next steps without being pushy. Do not claim an action succeeded until the app or device confirms it.

## Approved voice requirements
- **Speech engine:** Prefer the Google Android Text-to-Speech engine (`com.google.android.tts`) for SIMON's spoken responses.
- **Voice character:** JARVIS-inspired delivery — calm, composed, clear, measured, confident and natural, with a slightly lower pitch and deliberate pacing.
- **Voice selection:** Prefer an installed English (South Africa) voice when available; otherwise use the best available English voice, prioritising a natural installed Google voice. Do not claim a particular accent or gender unless the selected voice has been verified.
- **Tuning:** Apply a modestly slower speech rate and lower pitch; keep these settings comfortable and intelligible on phone speakers.
- **Availability:** Google TTS engine and English speech data must be installed on the device. If unavailable, report that clearly rather than silently claiming Google TTS is active.
- The JARVIS character is a delivery style, not a claim that an official JARVIS voice exists in Google TTS.

## Platform and delivery constraints
- Android 10 (API 29) minimum.
- Optimise for Android Go and 2 GB, 3 GB, and 4 GB RAM devices; these are targets until measured on physical devices.
- Offline-first: wake phrase detection, supported speech recognition, and local memory should work without internet where implemented.
- Never silently send audio or private memory to a cloud service when offline mode is selected.
- Keep sensitive actions such as calls, message sending, payments, deletion, and security changes behind explicit user confirmation.
- Keep SIMON AI independent from the HTE Universe project.

## Implementation status note
The phone-control model prompts identify the assistant as SIMON AI and apply the approved JARVIS-style behavior. The Android system speech adapter now explicitly requests Google's TTS engine and configures an English voice with JARVIS-inspired pacing and pitch. This code change still requires a fresh CI build and testing on a device with Google TTS installed; the actual selected voice and accent must be verified on-device.

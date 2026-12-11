# SIMON AI — Engineering TODO

This list tracks remaining verified engineering work. Kokoro via sherpa-onnx is the only TTS engine in the Android app. Google/Android system TTS and all cloud TTS providers are out of scope.

## 1. Kokoro performance and reliability
- [x] Measure Kokoro first-audio latency and per-sentence real-time factor.
- [x] Stream Kokoro-generated chunks while the current chunk plays.
- [x] Keep one prepared utterance ahead for streamed chat replies.
- [ ] Add first-audio latency reporting to the Settings diagnostics panel.
- [ ] Benchmark Kokoro thread counts on supported 2–4 GB Android devices.
- [ ] Benchmark int8 versus full-precision Kokoro on physical phones; choose by measured latency, RAM and battery.
- [ ] Compare sherpa-onnx CPU/XNNPACK/NNAPI execution where supported.
- [ ] Improve phrase-cache I/O and use a collision-resistant cache key.
- [ ] Warm Kokoro on wake detection and task start without loading it unnecessarily on memory-constrained devices.
- [ ] Tune idle unload and memory-pressure handling from device measurements.
- [ ] Expand stock phrase cache and test interruption during every speech state.

## 2. Voice identity and recognition
- [x] Make Kokoro the exclusive Android TTS engine.
- [x] Remove Google/Android system TTS and cloud TTS implementations and settings.
- [x] Keep the chosen Kokoro speaker profile across online and offline AI modes.
- [ ] Audition all installed Kokoro speakers on physical target phones and select the default by listening tests.
- [ ] Investigate a licensed African English voice identity compatible with the Kokoro pipeline; do not claim a Zambian/African voice until verified.
- [ ] Validate Sherpa wake-word and offline ASR with varied Zambian English accents, quiet speech and noisy environments.
- [ ] Keep Google SpeechRecognizer, where used for Hindi/Hinglish, clearly labelled as speech-to-text (ASR), never as speech synthesis.

## 3. AI reasoning and actions
- [ ] Test OpenAI and bundled SIMON Local routing, timeout, cancellation, malformed responses and fallback.
- [ ] Measure Qwen load time, first-token latency, tokens/second, peak RAM, thermal and battery impact on low-memory phones.
- [ ] Review API-key storage and migrate credentials to Android Keystore-backed encrypted storage with safe migration tests.
- [ ] Verify memory consent, cloud-sharing boundary, retention and deletion.
- [ ] Verify tool-call confirmation, duplicate-action prevention and success reporting.

## 4. Android cellular call controls
- [x] Keep manual answer, reject, end, return-to-call notification and Telecom audio-route controls.
- [x] Hard-disable auto-answer until a real, disclosed AI call path is implemented and verified.
- [x] State clearly that this Android build does not record calls or speak AI-generated audio to cellular callers.
- [ ] Test ROLE_DIALER, InCallService, lock-screen UI, call waiting, Bluetooth/speaker routing and OEM/carrier behaviour on physical devices.

## 5. Separate SIMON AI client-follow-up calling service
- [ ] Locate or create the separate backend/service repository and deployment environment.
- [ ] Implement authorised HTE booking/enquiry event intake, consent/disclosure, call scheduling, provider integration, recording controls, access control and founder-only review.
- [ ] Send the founder the recording and structured summary only after the caller has been informed and consent requirements are satisfied.
- [ ] Keep the founder in control of any personal follow-up; never trigger automatic HTE-side calls without authorisation.
- [ ] Run end-to-end tests with a test number before production use.

## 6. Release gates
- [ ] Run unit tests, lint, debug/release builds and CodeQL on the complete PR.
- [ ] Test on at least one Android Go/budget phone and one stronger Android phone.
- [ ] Capture physical-device evidence for wake phrase, Kokoro playback, offline model, background service, call controls and battery/memory behaviour.
- [ ] Do not label a feature complete until implementation, tests, failure handling and device verification all pass.

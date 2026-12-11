# Limitations (read this before trusting a claim)

**Android**
- No app can be guaranteed to run forever in the background. SIMON uses a foreground service and checks the microphone and the model server before use, and recovers when it can. Battery optimisation, the device manufacturer's process manager or low memory can still stop things; the settings in INSTALL.md reduce this, they do not remove it.
- Android 10+ blocks apps from switching Wi-Fi, Bluetooth or airplane mode directly; SIMON opens the right settings page and says so.
- Contact calls can use a spoken confirmation tied to the selected number. For a sensitive or ambiguous on-screen control, the person reviews and taps the control on the phone.
- Alarms and timers are handed to your clock app; Android gives no confirmation, so SIMON says "I've asked your clock app".
- "Wake up Simon" with the screen off works only while the microphone service is allowed to keep running; some phones silence it. SIMON detects a silenced microphone and reopens it, but whether it keeps hearing you on your Realme with the screen off is a device question.

**Local model (on-device)**
- SIMON Local runs the bundled llama.cpp-compatible runtime inside the Android app. The model is approximately 1 GB on disk and can use substantial RAM while loaded. It unloads after inactivity and Android memory pressure, but a 2–4 GB phone may still become slow while the model is active.
- The initial model download requires internet and an explicit owner action. Once installed, local inference does not require internet. The app does not require Termux, a separate computer or a LAN server.
- The Qwen2.5 1.5B model is small compared with cloud models. Long phone-control tasks, complex reasoning and some languages may be slower or less reliable. Online mode can route appropriate tasks to OpenAI when permitted.
- The local runtime is available only in APK builds that include a native binary for the phone's CPU ABI. A successful compile is not proof of runtime performance on every OEM device.

**Speech**
- Offline recognition (Kroko) and offline voice (Kokoro v0_19) are English-only. Hindi/Hinglish commands use Google's recognizer (needs the Google app, may use the internet). Replies are spoken in English. Offline Hindi would need a new recognizer and voice model; none was added because none could be tested here.
- "Wake up Simon" is detected offline; in Auto and Online modes the system recognizer handles Hindi commands, and follow-up listening without the wake word is turned off.

**Not implemented**
- Plain chat responses stream from the OpenAI-compatible transport and can be spoken incrementally. Tool-driven phone-agent turns are not streamed because tool calls and their results must be handled as complete turns.
- Calling or messaging a contact by name without the model (needs READ_CONTACTS); those requests go to the phone agent, with the confirmation gate.
- Searching inside other apps without the model; those go to the phone agent.
- Saving whole conversations or searching old chats (by design only explicit notes and taught app names are stored).
- openWakeWord, JNI-embedded llama.cpp, other model sizes: evaluated on paper only (see ARCHITECTURE.md); no measurement supports a change.
- The agent can draft text. The user completes keyboard submissions and sensitive controls.

---

# Second round: honest limits

**On-device runtime**
- `llama-server` is compiled for Android only in GitHub Actions. That cross-compile, the CPU flags (`armv8.2-a+dotprod+fp16`, chosen for your chip's cores), and running the binary from the app's library folder on Android 16 / Realme UI are **not verified**. If the build step fails the APK still builds without it.
- The two model download addresses are public Hugging Face files (`Qwen/Qwen2.5-1.5B-Instruct-GGUF` and a bartowski mirror). Their reachability and exact size could not be checked from here; the downloader reads size and SHA-256 from the server and verifies the file.
- Android can still kill a background app, and Android 12+ may stop child processes under memory pressure (the "phantom process" limit). The supervisor restarts the model on next use; it cannot prevent a kill.
- About 1 GB of RAM while loaded. It stops after 20 idle minutes and when Android asks apps to trim memory.

**Wake word**
- No claim of reliability is made. The change is a hypothesis-driven fix (see ARCHITECTURE). Screen-off behaviour depends on the phone's background-microphone policy. Detection rates exist for synthetic speech only (`RealEngineTestTuning`: Kokoro voices at several volumes over added hiss); there are none for a real voice on a phone. In a noisy room a quiet voice is still missed: gain cannot separate speech from noise that is as loud as it is.

**Calls and contacts**
- The Android Telecom integration is manual call control only (answer, decline, end, return to call and audio route). It does not conduct AI conversations with cellular callers, auto-answer or record calls. The separate SIMON AI client-follow-up calling service is not included in this repository and remains a separate backend milestone.
- Names are matched in Latin and Devanagari scripts; nicknames you use that are not in the contact list are not guessed. A call is never placed on a guess (weak matches are always confirmed). Without the call permission SIMON opens the dialer instead. "Call connected" is claimed only if the phone-state permission lets it see the call.
- Calls through WhatsApp or other apps are not supported by this fast path.

**Tasks**
- Only spoken-answer tasks can run in the background. A task that drives the screen cannot, because two tasks cannot share one screen; a newer screen task replaces it. A download that was already started in a browser or the system downloader keeps going by itself.
- Cancel stops the remaining steps. It never claims that a sent message or placed call was undone.
- If the agent asks you a question and you answer with a new command instead, the new command is read as the answer.

**YouTube**
- The first real video result is chosen from the way YouTube describes results to accessibility. If YouTube changes that, nothing is tapped and SIMON says so. Ads, sign-in prompts and consent screens can delay or block playback; "Playing ..." is said only when sound actually starts.

**Memory**
- Notes, taught app names, "I mean" corrections and the last 100 task lines are stored locally. Whole conversations are **not** persisted across restarts (only the last three exchanges are kept in memory while the service runs). Cloud models get only answer-style notes unless "Let cloud AI see my memories" is on. Secrets (passwords, one-time codes, card/ID numbers) are never stored.

**Speech**
- Offline recognition and voice are still English only. For unclear speech SIMON uses Google's alternative transcriptions (Hindi mode), your "when I say X, I mean Y" corrections, sound-alike app confirmation and fuzzy app and contact matching; the offline recognizer gives one guess only.


**Storage Manager**
- The inventory lists audio and video items that Android exposes through MediaStore and for which the owner granted permission. It does not inspect other apps' private data folders.
- Android's system deletion confirmation is required. SIMON does not automatically remove recordings, memories or model files.
- Available storage values come from Android filesystem statistics; system-reserved space and OEM storage accounting can make displayed values differ slightly from Settings.

**Speaker identity**
- Speaker matching is local and compares a fresh single-speaker sample against profiles explicitly enrolled with consent. It does not discover a person's real name from an unregistered voice.
- The English VoxCeleb speaker-embedding model may be less accurate for Zambian accents, noisy environments, short clips, illness or emotional speech. The match threshold needs testing on the owner's actual device and speakers.
- Voice identification is not secure authentication and must not unlock the phone or authorise sensitive actions.
- The current feature is a manual sample-based identity check. Automatic speaker labels during continuous conversation or multi-person calls need a diarization pipeline and separate validation.

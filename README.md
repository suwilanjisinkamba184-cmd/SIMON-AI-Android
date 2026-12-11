<div align="center">

<img src="docs/images/icon.png" alt="SIMON AI" width="96" />

# SIMON AI

**Your personal voice assistant for Android — offline-first, privacy-aware and optimised for budget phones.**

Say *"Wake up Simon, text Mum I'm on my way"* and SIMON opens the app, finds the chat, drafts the message and lets you review and tap Send on your phone. AI is provided by OpenAI online or SIMON Local on this phone.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Android 10+](https://img.shields.io/badge/Android-10%2B-3DDC84?logo=android&logoColor=white)](#requirements)
[![Kotlin](https://img.shields.io/badge/Kotlin-2.0-7F52FF?logo=kotlin&logoColor=white)](https://kotlinlang.org)


[Download](#install) · [Features](#features) · [How it works](#how-it-works) · [Contributing](CONTRIBUTING.md)

<br />

<img src="docs/images/home.png" alt="Home screen" width="200" />&nbsp;
<img src="docs/images/models.png" alt="Models" width="200" />&nbsp;
<img src="docs/images/settings.png" alt="Settings" width="200" />&nbsp;
<img src="docs/images/downloads.png" alt="Setup" width="200" />

</div>

---

## Table of contents

- [Why SIMON?](#why-SIMON-AI-Android)
- [Features](#features)
- [Install](#install)
- [First-time setup](#first-time-setup)
- [AI providers](#ai-providers)
- [How it works](#how-it-works)
- [Voice speed](#voice-speed)
- [Building from source](#building-from-source)
- [Project structure](#project-structure)
- [Privacy and safety](#privacy-and-safety)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)
- [License](#license)

## Why SIMON AI?

Phone assistants can answer questions, but most of them can't use your apps for you. SIMON can. It reads the screen through Android's accessibility service, decides what to tap and type with the AI model you choose, and keeps going until the job is done.

- **Hands-free.** Wake word detection, speech recognition and the voice all run on the phone.
- **Two AI providers.** Use OpenAI online or SIMON Local on the phone. No separate computer or LAN model server is required.
- **Works with any app.** SIMON uses apps the way you do, so it doesn't need special integrations.
- **Open source** under the MIT licence.

## Features

### Voice and conversation
- **"Wake up Simon" wake word.** Offline keyword spotting with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), so no audio leaves the phone while it waits.
- **Talk naturally.** Talk over SIMON to interrupt it, or just say "stop". After it answers, carry on without the wake word ("...and tell her I'll be late"); it remembers the last few exchanges. Say "Wake up Simon" during a task to stop or redirect it.
- **One-breath commands.** "Wake up Simon, turn on the flashlight" works without waiting for a prompt. If you pause after "Wake up Simon", it asks "Yes?".
- **Offline speech recognition** with a streaming Zipformer model. Quiet voices, like someone across the room, are boosted automatically. Google's SpeechRecognizer is an optional speech-to-text (ASR) fallback only; all speech synthesis remains Kokoro.
- **One speech engine: Kokoro.** [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) runs on the phone through sherpa-onnx. Choose from the voices actually included in the installed model. Every SIMON spoken response uses Kokoro, online or offline; there is no Google/Android system TTS or cloud TTS fallback.

- **A voice that keeps up with the conversation.** Kokoro starts speaking after the first clause of a reply and makes each next sentence while the current one plays, so there is no silence between them. It measures how fast your phone makes speech and adjusts to it. See [Voice speed](#voice-speed).
- SIMON uses the phone's echo cancellation and tells its own voice apart from yours, so it doesn't interrupt itself.

### Phone control
- Taps, long-presses, types, scrolls, swipes, presses Back/Home and opens apps.
- Can take screenshots for vision models when the screen text isn't enough.
- Asks you a spoken question when it needs to, for example *"Which Sarah, Sarah Jones or Sarah Lee?"*
- Wakes the screen and asks you to unlock when the phone is locked.

### Show me how

With phone control enabled, say or type “SIMON, show me how to change text size”, “show me how to use dark mode”, or “show me how to change notifications for Clock”. SIMON opens Android Settings and outlines the control for you to use. For text size, it follows you from Display to the font slider. You can scroll to find a setting or leave Settings to end the guide. The guides run offline.

### Share to SIMON

Select a passage in another Android app, tap **Share → SIMON**, and review or edit the text. Choose **Read aloud**, **Summarize**, or **Draft a reply**. You can edit and copy the result back to the original app. A shared URL is treated as text.

Sharing works with the assistant switched off and without microphone or phone-control permissions. It uses your configured voice and AI mode. In **Offline** mode, reading uses the downloaded Kokoro voice and summaries and drafts use the installed on-device model. Shared passages and results stay out of task history.

**Turn a message into a plan.** Share “Dinner Friday at 7 at Priya’s, bring the charger” and tap **Create event**. Review the title, place and packing list, confirm which Friday, and choose a local time. **Open event in calendar** opens a draft to save. **Draft packing reminder** opens a separate calendar entry 30 minutes earlier. Choose the alert and save each entry in your calendar. Planning works offline without a model. Automatic extraction recognizes common English dates and times. You can fill in every field yourself.

### Personal routines

In **Home → Routines**, run **Study time** to set media volume to 20% and ask your clock app to start a 25-minute timer. Tap the routine name to edit it. **Add your notes app** lets you choose which installed app should open next.

Choose **Create your own** to name a routine and arrange up to five actions. Tap a step to change, move, or remove it, then choose **Preview and save**. Say “Wake up Simon, study time”, type the name on Home, or tap **Run**. You can also say “run routine” followed by its name.

Routine steps run locally on an unlocked phone. If a step fails, SIMON tells you which step stopped. Say or type “continue routine” to skip it and run the remaining steps, or “cancel” to stop. A new command or locking the phone clears a paused routine.

### Two AI providers, automatic routing
- OpenAI handles online reasoning; SIMON Local uses the bundled phone-resident model.
- SIMON routes automatically and can fall back to the local runtime when offline or when policy selects it.
- The local model is downloaded only after the owner explicitly starts the download.

### Built for everyday use
- **Floating bubble.** Outside the app, a small orb waits at the edge of the screen: tap it to talk, drag it anywhere, hold it to open SIMON. It can be switched off in Settings.
- **Dynamic Island.** A black pill just below the camera shows what SIMON is doing. Its sound bars move with your voice while it listens, and its border lights up and moves with SIMON's voice while it talks. Tap it to open a card with the task, live progress and buttons to stop or open the app.
- Runs as a foreground service, and can start at boot.
- A setup walkthrough covers permissions, phone control, battery settings and downloads.
- **"About you" notes** help with names, e.g. *"My wife is saved as 'Amaka' in WhatsApp."*
- **Tips for apps** tell the model how an app is laid out, e.g. *"WhatsApp: the search icon is at the top right."* A few common apps have tips built in.
- **Crash reports.** If the app crashes, the next launch offers a report you can share.

<div align="center">
<img src="docs/images/island-listening.png" alt="Island while listening" width="260" />&nbsp;&nbsp;
<img src="docs/images/island-speaking.png" alt="Island while speaking" width="260" />
<br /><br />
<img src="docs/images/island-expanded.png" alt="Island expanded" width="420" />
</div>


### Storage and voice identity
- **Storage Manager** reports internal storage use and lists accessible audio/video media with size and date. Preview items before selecting them for deletion; Android displays the final confirmation. SIMON never deletes recordings automatically.
- **Voice Identity** lets the owner enroll their own voice and other consenting speakers. Voice embeddings are encrypted on the phone. SIMON matches only registered speakers and reports unknown voices as unknown. Voice matching is not phone authentication; live multi-speaker diarization is a separate capability that still needs validation.

## Install

### Requirements
- Android 10 (API 29) or newer.
- An Android phone or emulator using `arm64-v8a`, `armeabi-v7a` (32-bit ARM), or `x86_64`. Choose the APK for your device, or use the universal APK if you are unsure.
- About 300 MB for the app and speech assets, plus approximately 1 GB if you choose to install the on-device language model.
- An OpenAI API key for online AI is optional if you use only local features. SIMON Local runs inside the Android app; no PC, Termux or separate server is needed.

### Download
1. Download a SIMON AI APK from [**Releases**](https://github.com/suwilanjisinkamba184-cmd/SIMON-AI-Android/releases).
2. Open it on your phone. If asked, allow your browser or file manager to **install unknown apps**.
3. Open SIMON and follow the setup walkthrough.

> SIMON is not on the Play Store. Google restricts apps that use the accessibility service the way SIMON does, so it's distributed for sideloading.

## First-time setup

The walkthrough guides you through each step and ticks it off when it's done. You can run it again from Settings.

| Step | What it's for |
|---|---|
| **Microphone and notifications** | Hearing "Wake up Simon", and the status notification. |
| **Phone control** (accessibility service) | Reading the screen and tapping and typing for you. On Android 13+ you may see *"Restricted setting"*. Fix it in *Settings → Apps → SIMON → ⋮ → Allow restricted settings*, then try again. |
| **Background running** | Stops Android from closing SIMON. On Samsung, Xiaomi, Huawei and similar phones, also set SIMON to *Unrestricted* in its battery settings. |
| **Downloads** (175 MB, use Wi-Fi) | Wake word (17 MB), speech recognition (57 MB) and the Kokoro voice (100 MB). |
| **A model** | Choose a provider, paste a key, and tap *Test connection*. |

<div align="center">
<img src="docs/images/onboarding.png" alt="Welcome" width="200" />&nbsp;
<img src="docs/images/model-edit.png" alt="Adding a model" width="200" />
</div>

## AI providers

| Provider | Default model | Notes |
|---|---|---|
| Provider | Model | Notes |
|---|---|---|
| **OpenAI** | Account-selected model | Requires an API key and internet access. |
| **SIMON Local** | Qwen2.5 1.5B Instruct Q4_K_M | Runs on the phone through the bundled runtime. Approximately 1 GB download; owner-initiated; no API key or external server. |

Small local models struggle with long, multi-step phone tasks. If results are unreliable, try a bigger model, or turn on screenshots with a vision model.

## Instant commands, memory and AI modes

Simple commands run without the AI model, so they are fast and work offline: "open YouTube", "go back", "scroll down", "volume up", "turn on the flashlight", "pause the music", "set a timer for 5 minutes", "what time is it", "search for pizza near me". Hinglish ("YouTube kholo", "awaaz kam karo") and Devanagari Hindi work too. Anything else goes to the AI as before.

- **AI mode** (Settings > Assistant): *Auto* and *Online* prefer OpenAI when internet is available and can fall back to SIMON Local on this phone; when internet is unavailable they use the local model. *Offline* uses only the on-device model and never sends assistant requests to a cloud AI provider. Say "offline mode" / "online mode" / "automatic mode" to switch.
- **Memory**: "when I say yt, open YouTube", "remember that I prefer short answers", "forget my wifi name", "what do you remember". Manage everything in Settings > Assistant > Memories. It stays on the phone.
- **On-phone model**: SIMON Local uses the built-in runtime and a model stored in app-private internal storage. Download it from Settings when you choose; mobile-data download is separately opt-in. It starts on demand and unloads after inactivity to return RAM. No Termux or external server is required.
- Design notes and honest limits: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## How it works

```mermaid
flowchart LR
    A["Microphone"] --> B["Wake word<br/>(on device)"]
    B --> C["Speech to text<br/>(on device)"]
    C --> D{"Agent loop"}
    D -- "read screen" --> E["Accessibility<br/>service"]
    E -- "numbered list of<br/>on-screen elements" --> D
    D -- "screen + task" --> F["AI model<br/>(OpenAI or SIMON Local)"]
    F -- "next action:<br/>tap 12, type, scroll…" --> D
    D -- "perform action" --> E
    D -- "finished" --> G["Kokoro voice<br/>(on device)"]
```

1. **Listen.** One microphone stream feeds the wake word detector. After "Wake up Simon", the same audio, including the moment just before the wake word, goes to the speech recognizer, so nothing you say is cut off.
2. **Look.** The accessibility service turns the current screen into a compact numbered list, like `[12] Button "Send"`.
3. **Think.** The model gets the task, the screen and a set of tools: `tap`, `type_text`, `scroll`, `swipe`, `open_app`, `press_key`, `look_at_screen`, `ask_user`, `finish` and more. It picks one action.
4. **Act.** SIMON performs the action, reads the screen again and repeats until the model calls `finish`.
5. **Reply.** The result is spoken aloud and shown on the task island.

## Voice speed

Kokoro is a large model, and on many phones it makes speech only about as fast as it plays. SIMON is built around that, so a reply sounds continuous instead of stopping and starting.

| | Before | Now |
|---|---|---|
| Wait before the second sentence of a streamed answer | 2.7 s | 0.2 s |
| First sound, for a reply that opens with a long sentence | 9.2 s | 2.0 s |
| Total silence inside that reply | 5.4 s | 2.1 s |

Measured with the real Kokoro model (int8, 4 threads) on a desktop CPU where it makes speech about as fast as it plays, which is roughly a phone that only just keeps up. Times on a phone will differ.

How it gets there:

- **The next sentence is made while this one plays.** Speech is made on one thread and played on another. For a streamed answer, SIMON hands Kokoro the sentence that comes next, so it is ready when the current one ends.
- **Speech starts after the first clause.** A reply is cut into pieces. The first is at most 40 characters, cut at a comma where there is one, so the first sound doesn't wait for a whole sentence.
- **Pieces fit the phone.** Kokoro times itself as it speaks. A piece is only as long as can be made before the speech already waiting runs out. On a fast phone pieces grow to 150 characters. On a phone that makes speech slower than it plays they stay at 60 or fewer, so the pauses that can't be avoided are short and mostly fall at commas and full stops.
- **Lighter on modest phones.** The model runs on the phone's fast cores only (2 to 4 threads). On phones with 4 GB of memory or less it makes shorter pieces, which need less memory.

After a voice preview, Settings tells you if Kokoro takes longer to make speech than to play it on your phone. If it does, use a shorter response or a faster supported device; SIMON never changes to another TTS engine.

## Building from source

You need **JDK 17+** and the **Android SDK** (API 35). Android Studio provides both.

```bash
git clone https://github.com/suwilanjisinkamba184-cmd/SIMON-AI-Android.git
cd SIMON-AI-Android
./gradlew assembleDebug        # the first build downloads sherpa-onnx (50 MB)
adb install -r app/build/outputs/apk/debug/app-universal-debug.apk
```

Run the tests:

```bash
./gradlew testDebugUnitTest    # UI flows, crash safety, layout checks; screenshots go to app/build/screenshots
./gradlew lintDebug
```

You can also run the voice pipeline against the real speech engine and models on your computer. See [CONTRIBUTING.md](CONTRIBUTING.md#real-engine-tests).

## Project structure

```
app/src/main/java/com/SIMON-AI-Android/assistant/
├── agent/
│   ├── PhoneAgent.kt              # the agent loop, system prompt and tools
│   ├── Llm.kt                     # ChatSession interface and connection test
│   ├── AnthropicSession.kt        # retained transport adapter; not selectable in the app
│   └── OpenAiCompatibleSession.kt # OpenAI-compatible transport adapter
├── accessibility/
│   ├── SIMONAccessibilityService.kt  # taps, typing, gestures, screenshots
│   └── ScreenReader.kt                # screen → numbered element list
├── voice/
│   ├── VoiceInput.kt         # microphone, wake word and offline speech recognition
│   ├── MicGain.kt            # lifts a normal or quiet voice to the level the models expect
│   ├── Kokoro.kt             # on-device neural voice
│   ├── SpeechChunks.kt       # cuts text into short pieces so speech starts sooner
│   ├── SpeechPacer.kt        # sizes each piece to how fast this phone makes speech
│   ├── Cpu.kt                # how many threads the voice model uses (the phone's fast cores)
│   ├── Voice.kt              # Kokoro-only speech output
│   ├── AudioOut.kt           # shared speaker output, interruption and loudness for the island
│   ├── Kokoro.kt             # sherpa-onnx local neural TTS
│   ├── CommandListener.kt    # Google speech recognizer fallback
│   └── ModelDownloader.kt    # downloads and safely unpacks the models
├── service/
│   ├── SIMONService.kt      # foreground service: wake → listen → act → reply
│   └── BootReceiver.kt
├── ui/                       # Home, Models, Settings, onboarding, task island
├── Settings.kt               # preferences, providers and model profiles
└── CrashReporter.kt
```

## Privacy and safety

- **Voice privacy.** Wake detection runs on your phone. In Auto and Online modes the system speech recognizer may use its provider's servers.
- **What gets sent:** while a task is running, the active application's accessible text (and its window image on Android 14 or newer, if you enable screenshots) goes to the model provider you chose. Speech synthesis always runs locally through Kokoro; spoken text is not sent to a TTS provider. Select Offline to keep assistant processing on-device.
- **Task history** stores action descriptions locally when **Remember what tasks I have done** is enabled. Related task titles can be shared with a cloud model if you enable cloud memory sharing. Replay steps stay on the device.
- **Upgrading an existing profile.** Re-enter its API key once so SIMON can associate the credential with the selected provider and server. Update saved HTTP model or voice URLs to HTTPS.
- **API keys** are stored in the app's private storage and only sent to the provider they belong to.
- **Confirming actions.** Contact calls can use a single spoken confirmation for a specific number. SIMON asks you to complete ambiguous controls, sends, and purchases on the phone.
- **Safety rules.** SIMON is told to ask before payments, purchases, deletions or security changes, to ask when a contact is ambiguous, and to treat text on screen as content, not instructions. These rules live in the prompt, and **models can still make mistakes**. Watch what it does until you trust it. You can stop a task at any time from the task island or the notification.

Found a security problem? Please see [SECURITY.md](SECURITY.md).

## Limitations

- **Android only.** iOS doesn't allow one app to control others.
- **The phone must be unlocked** for SIMON to act. Android doesn't allow accessibility actions behind the lock screen.
- **Wake word accuracy** was measured with synthetic speech (18/18 detected, 0/60 false alarms on sound-alike phrases). Real rooms are noisier. The mic button and the notification's *Talk* button always work.
- **Android 14+** may block a microphone service from starting at boot. If so, open the app once.
- **Interrupting** works best on phones with good echo cancellation (most recent phones). With the speaker very loud, "stop" may occasionally need repeating; tapping the island always works.
- **Battery:** listening for the wake word uses a little power continuously.

## Roadmap

Ideas we'd love help with:

- [ ] More languages for the wake word, speech recognition and voice
- [x] Custom wake words. In **Settings → Listening → Wake phrase**, add an English phrase or clear it to restore the default. “Wake up Simon” and “SIMON” also work with a custom phrase.
- [x] 32-bit ARM and x86_64 builds
- [x] Task history with replay of each step. Open **Home → Task history**, choose a task, and use **Previous** and **Next** to review what happened. The latest 100 saved tasks stay on your phone. You can delete individual entries, clear the history, or turn off recording in Settings.
- [x] Per-app tips that help the model. Common apps such as WhatsApp, YouTube and Gmail have built-in tips. Add your own in **Settings → About you → Tips for apps**, one per line, e.g. `WhatsApp: the search icon is at the top right`.
- [x] Translations of the app interface. The app is available in English and Hindi; it follows the phone's language, and on Android 13+ you can choose it per app. See [CONTRIBUTING.md](CONTRIBUTING.md#translating-the-app) to add another language.

## Contributing

Contributions are welcome: bug reports, testing on more phones, new providers, translations and code. See **[CONTRIBUTING.md](CONTRIBUTING.md)** for how to build, test and send a pull request. Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Acknowledgements

SIMON is built on these open-source projects and models. Each keeps its own licence.

| Project | Used for | Licence |
|---|---|---|
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) | On-device wake word, speech recognition and text-to-speech engine | Apache-2.0 |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) | The voice | Apache-2.0 |
| [Zipformer keyword spotter](https://k2-fsa.github.io/sherpa/onnx/kws/index.html) (gigaspeech 3.3M) | "Wake up Simon" detection | See model page |
| [Kroko streaming Zipformer](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) | Speech recognition | See model page |
| [Anthropic Java SDK](https://github.com/anthropics/anthropic-sdk-java) | Retained transport dependency; not a selectable AI provider | MIT |
| [OkHttp](https://github.com/square/okhttp) | OpenAI-compatible APIs | Apache-2.0 |
| [Apache Commons Compress](https://commons.apache.org/proper/commons-compress/) | Unpacking model downloads | Apache-2.0 |
| [Material Components](https://github.com/material-components/material-components-android) | UI | Apache-2.0 |

The voice and speech models aren't included in this repository. The app downloads them from the sherpa-onnx releases on first use.

*SIMON is an independent project. It is not affiliated with or endorsed by Marvel, Disney, Anthropic, OpenAI or Google.*

## Call Assistant status

The Android app currently provides Telecom-based manual call controls when SIMON is granted the default Phone role. It does not run an AI conversation with cellular callers, auto-answer, or record calls. The separate SIMON AI client-follow-up calling service is not included in this Android repository and must be audited and built as a separate service.

## SIMON AI project notes

SIMON AI is an independent adaptation of [judejulius/jarvis](https://github.com/judejulius/jarvis). The upstream MIT licence and notices are retained. The initial compatibility target is Android 10 (API 29)+, including Android Go and low-memory devices. Android Go performance, wake-word reliability, offline operation and battery use must be validated on physical devices before a release is declared ready.

The default wake phrase is **“Wake up Simon”**.

## License

[MIT](LICENSE). Use it, change it and share it.

<div align="center">
<br />
If SIMON is useful to you, please consider giving it a star.
</div>

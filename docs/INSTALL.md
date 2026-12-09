# SIMON AI — Android installation and setup

## Requirements

- Android 10 (API 29) or newer.
- Supported CPU ABI included in the APK (arm64-v8a is preferred).
- Microphone permission for voice commands and voice identity.
- Optional: an OpenAI API key for online reasoning.
- Optional: approximately 1 GB of additional free internal storage for the Qwen2.5 1.5B Q4_K_M local language model. Speech assets and speaker identity model use additional space.

## Install

1. Download the latest SIMON AI APK from [GitHub Releases](https://github.com/suwilanjisinkamba184-cmd/SIMON-AI-Android/releases).
2. Open the APK and allow installation from your browser or file manager if Android asks.
3. Open SIMON AI and complete the setup walkthrough.
4. Grant only the permissions needed for the features you enable. Microphone, notifications and accessibility/phone-control permissions are explained in the app.

## Configure the two AI providers

### OpenAI (online)

1. Open Settings → Models.
2. Select OpenAI and enter your API key.
3. Test the connection.
4. OpenAI requires internet access and may incur API charges.

### SIMON Local (on this phone)

1. Open Settings → Assistant.
2. Keep SIMON Local enabled.
3. Choose **Download on-device model**. The Qwen2.5 1.5B Q4_K_M file is approximately 1 GB.
4. The model is stored in SIMON's private internal app storage.
5. Choose **Start local model** to start it, or let SIMON start it when a local task needs it.
6. SIMON unloads the model after inactivity to return RAM.

The download is never started automatically. Mobile-data downloading is a separate opt-in. After the model is installed, local inference works without internet. No desktop computer, Termux installation, rented server or LAN model endpoint is required.

## Storage Manager

Open Settings → Storage Manager to view internal storage use and accessible audio/video files. Preview recordings before selecting them. Android asks for confirmation before deleting selected media. SIMON never deletes recordings or memories automatically.

## Voice Identity

Open Settings → Voice Identity. Download the approximately 26.5 MB speaker model, enter the speaker's name and confirm that they consent to enrollment, then record a clear five-second sample. Repeat for other consenting speakers. Identification compares a fresh sample with enrolled profiles and returns **Unknown speaker** when no match is reliable.

Voice profiles are encrypted with Android Keystore and stay on the phone. Voice matching is not a security credential and must not be used to unlock the phone or approve sensitive actions. The current screen performs one-speaker sample matching; automatic speaker labels in multi-person live conversations require a separate diarization feature and further device testing.

## Low-memory devices

The local language model is about 1 GB on disk and uses substantial RAM while running. On 2–4 GB devices:
- Close other memory-heavy apps before starting SIMON Local.
- Let SIMON unload the model when idle.
- Do not expect desktop-level response speed.
- If the phone becomes slow, disable SIMON Local and use OpenAI while online.
- The local runtime uses one process and a small worker-thread count; actual speed depends on the phone chipset and free RAM.

## Troubleshooting

- **Local runtime unavailable:** install a release APK that contains the native runtime for the phone's CPU ABI.
- **Not enough storage:** review recordings in Storage Manager. Do not remove SIMON's model files unless you intend to download them again.
- **Local model will not start:** restart SIMON, close other heavy apps and inspect the in-app status message.
- **Voice model download fails:** retry on Wi-Fi. SIMON verifies the model's SHA-256 before installing it.
- **Speaker match is unknown or incorrect:** use a clean five-second sample in a quiet place, re-enroll with consent, and remember that accents, background noise and short utterances affect matching.

## Diagnostics

GitHub Actions provides build, test and lint results for each pull request. Device validation is still required for microphone capture, speaker-match quality, media permission flows, deletion confirmation, memory pressure and battery behaviour.

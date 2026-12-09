# SIMON Local — phone-resident inference

The former external LM Studio workflow is retired for the Android app. SIMON Local now runs the bundled llama.cpp-compatible runtime inside the app. No Windows PC, Termux installation, private Wi-Fi server or separate LAN endpoint is required.

## Setup

1. Open SIMON AI → Settings → Assistant.
2. Leave **SIMON Local** enabled if you want local inference available.
3. Select **Download on-device model**. The Qwen2.5 1.5B Instruct Q4_K_M model is approximately 1 GB.
4. The model is stored in SIMON's private internal app storage.
5. Once downloaded, select **Start local model** to warm it up, or let SIMON start it when a local task needs it.
6. The runtime unloads after the configured idle period to return memory to the phone.

## Data and network behaviour

- The local model and its logs stay in the app-private storage area.
- The local inference socket is private to the app and is not exposed to the local network.
- OpenAI remains the online provider and requires internet access.
- Local inference does not require internet after the model has been downloaded.
- The initial model download requires internet. Mobile-data download is separately opt-in.
- The app will not download the large model automatically. The owner must start the download from Settings.

## Device constraints

The model is about 1 GB on disk and may use substantial RAM while loaded. SIMON should unload it after inactivity and avoid running other large models at the same time. A 4 GB phone may run it with reduced context and one worker thread, but responsiveness varies by chipset and available memory. If the device becomes slow, disable SIMON Local and use OpenAI while online.

## Troubleshooting

- **Runtime unavailable:** install the build variant that packages the native runtime for the device ABI.
- **Model not installed:** use the explicit download button while connected to Wi-Fi.
- **Not enough storage:** use SIMON Storage Manager and review files manually; do not delete SIMON's model files unless you intend to download them again.
- **Runtime fails to start:** close memory-heavy apps, restart SIMON, and inspect the in-app diagnostics. The model is not a separate server process managed outside SIMON.

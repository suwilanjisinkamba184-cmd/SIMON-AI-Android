# SIMON AI

Personal voice assistant web workspace rewritten from the original Android project into React, TypeScript, Vite, and Tailwind CSS.

## What was ported

- **Home Console**: Obsidian and antique-gold interface featuring the interactive `ArcReactor` canvas orb, live Task Island overlay, draggable desktop Floating Bubble, power and abort controls, text + Web Speech API voice command bar, active timer/volume readouts, offline "Show me how" guides, and quick routines.
- **Instant Command Router**: TypeScript port of `Lexicon`, `FastCommandRouter`, `GuideTopic`, `MemoryIntentParser`, and `SensitiveFilter` supporting English, Hinglish, and Devanagari normalization, timers, volume, mode/language switching, offline guides, and local memory commands.
- **SIMON Brain (Models)**: Two-slot provider configuration matching the original app (`OpenAI` online primary and `SIMON Local` device slot), fallback toggle, and live OpenAI connection test using your own browser-stored key.
- **Routines**: Full CRUD editor for up to 5 ordered steps (media volume, timer, open app), duplicate-name validation, and step-by-step execution logged to task history.
- **Share to SIMON & Event Planner**: Paste text to read aloud, summarize, draft a reply, or extract a calendar event draft (`MessagePlan`) with `.ics` export for the event and a 30-minute-prior packing reminder.
- **Task History & Replay**: Stores up to 100 tasks locally with a step-by-step Previous/Next replay dialog.
- **Settings**: Voice engine picker (11 Kokoro profiles + cloud voice configs), speed control and preview, AI mode (`Auto` / `Online` / `Offline`), wake phrase validation, Memories manager, Call assistant policy, Storage manager, Voice identity enrollment, Built-in app tips, and setup walkthrough.

## Development

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run lint
npm run build
```

## Browser limitations

Android-specific OS integrations (background wake-word spotting via sherpa-onnx, Accessibility screen control, cellular `InCallService`, flashlight hardware, and bundled GGUF `llama.cpp` inference) cannot run natively inside a web browser and are mapped to local routing, Web Speech APIs, or browser storage where applicable.

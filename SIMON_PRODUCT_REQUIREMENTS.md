# SIMON AI — Approved Product Requirements

## Approved assistant personality
- **Profile:** JARVIS-style assistant.
- **Behavior:** Intelligent, professional, composed, observant, concise, naturally conversational, and quietly proactive.
- **Interaction:** Speak clearly and directly. Anticipate useful next steps without being pushy. Do not claim an action succeeded until the app or device confirms it.

## Approved voice target
- **Preferred voice:** Natural conversational African male English.
- This is the required voice direction for voice selection and evaluation.
- Do not describe an existing British, American, generic system, or cloud voice as an African English voice unless its accent and delivery have been verified.
- The current built-in Kokoro voice inventory does not establish that this voice target is available. Source and evaluate a suitable voice before marking this requirement complete.
- Preserve a usable local fallback, but disclose when it does not meet the preferred accent target.

## Platform and delivery constraints
- Android 10 (API 29) minimum.
- Optimise for Android Go and 2 GB, 3 GB, and 4 GB RAM devices; these are targets until measured on physical devices.
- Offline-first: wake phrase detection, supported speech recognition, and local memory should work without internet where implemented.
- Never silently send audio or private memory to a cloud service when offline mode is selected.
- Keep sensitive actions such as calls, message sending, payments, deletion, and security changes behind explicit user confirmation.
- Keep SIMON AI independent from the HTE Universe project.

## Implementation status note
The phone-control model prompts have been updated to identify the assistant as SIMON AI and apply the approved JARVIS-style behavior. The preferred African male English voice remains a product target, not a claim that a matching voice has already been integrated or tested.

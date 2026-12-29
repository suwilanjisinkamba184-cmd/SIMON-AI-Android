import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { SimonSettings } from '../lib/types';
import { DEFAULT_WAKE_PHRASE } from '../lib/router';

interface OnboardingModalProps {
  open: boolean;
  settings: SimonSettings;
  onUpdateSettings: (patch: Partial<SimonSettings>) => void;
  onGoToModels: () => void;
  onClose: () => void;
}

const STEPS = [
  {
    title: "Hello, I'm SIMON",
    body: `Say "${DEFAULT_WAKE_PHRASE}" and tell me what you need: run routines, remember notes, plan events, or control your workspace.`,
    action: 'Get started',
  },
  {
    title: 'Let me hear you',
    body: 'SIMON uses your browser microphone when you tap Talk. Listening stays local until you send a prompt to an online model.',
    action: 'Continue',
  },
  {
    title: 'Ears and a voice',
    body: 'Select your voice profile and local asset preferences. On Android, wake word (17 MB), speech recognition (57 MB), and Kokoro (100 MB) run offline.',
    action: 'Mark assets ready',
  },
  {
    title: 'Connect my brain',
    body: 'Choose OpenAI for online intelligence, or use SIMON Local for instant commands, routines, memories, and message planning on this device.',
    action: 'Open Brain settings',
  },
  {
    title: 'All systems online',
    body: `You are ready to begin. Try "${DEFAULT_WAKE_PHRASE}, set a timer for 5 minutes" or open Routines to run Study time.`,
    action: 'Turn on SIMON',
  },
];

export function OnboardingModal({
  open,
  settings,
  onUpdateSettings,
  onGoToModels,
  onClose,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const current = STEPS[step];

  const handlePrimary = () => {
    if (step === 2) {
      onUpdateSettings({
        downloads: { ...settings.downloads, wakeWord: true, speech: true, voice: true },
      });
      setStep(3);
      return;
    }
    if (step === 3) {
      onUpdateSettings({ onboarded: true });
      setStep(0);
      onClose();
      onGoToModels();
      return;
    }
    if (step === STEPS.length - 1) {
      onUpdateSettings({ onboarded: true, switchedOn: true });
      setStep(0);
      onClose();
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Setup walkthrough"
    >
      <div className="w-full max-w-md rounded-2xl border border-stroke bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs tabular-nums text-silver-dim">
            Step {step + 1} of {STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setStep(0);
              onClose();
            }}
            aria-label="Close setup"
            className="rounded-lg p-1.5 text-silver-dim hover:bg-surface-high hover:text-ivory cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex gap-1.5">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-gold' : 'bg-stroke'
              }`}
            />
          ))}
        </div>

        <h2 className="mt-6 text-2xl font-semibold tracking-tight text-ivory">
          {current.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-silver-dim">
          {current.body}
        </p>

        {step === 2 && (
          <div className="mt-4 divide-y divide-stroke/70 rounded-xl border border-stroke bg-obsidian px-4">
            {[
              { label: 'Wake word detector', size: '17 MB', done: settings.downloads.wakeWord },
              { label: 'Speech recognition', size: '57 MB', done: settings.downloads.speech },
              { label: 'Kokoro voice profile', size: '100 MB', done: settings.downloads.voice },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2.5 text-xs">
                <span className="text-ivory">{item.label}</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-silver-dim">
                  {item.done ? <Check className="h-3.5 w-3.5 text-ok" /> : item.size}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onUpdateSettings({ onboarded: true });
              setStep(0);
              onClose();
            }}
            className="text-xs font-medium text-silver-dim hover:text-ivory cursor-pointer"
          >
            Skip for now
          </button>
          <button
            type="button"
            onClick={handlePrimary}
            className="rounded-xl bg-gold px-5 py-2.5 text-xs font-medium text-gold-on hover:bg-gold/90 transition-colors cursor-pointer"
          >
            {current.action}
          </button>
        </div>
      </div>
    </div>
  );
}

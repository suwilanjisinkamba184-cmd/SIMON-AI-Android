import { useState } from 'react';
import {
  HardDrive,
  PhoneCall,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { Toggle } from './Toggle';
import {
  BUILT_IN_APP_TIPS,
  DEFAULT_WAKE_PHRASE,
  SENSITIVE_REFUSAL,
  isSensitiveText,
  isValidWakePhrase,
  normalizeWakePhrase,
} from '../lib/router';
import { getLocalStorageBreakdown } from '../lib/store';
import { speakText } from '../lib/voice';
import {
  AiMode,
  AppAlias,
  CLOUD_VOICES,
  KOKORO_VOICES,
  MemoryFact,
  PhraseCorrection,
  SimonSettings,
  VoiceEngineId,
  VoiceIdentityProfile,
} from '../lib/types';

interface SettingsViewProps {
  settings: SimonSettings;
  memories: MemoryFact[];
  aliases: AppAlias[];
  phrases: PhraseCorrection[];
  speakers: VoiceIdentityProfile[];
  onUpdateSettings: (patch: Partial<SimonSettings>) => void;
  onAddMemory: (text: string, style: boolean) => void;
  onDeleteMemory: (id: number) => void;
  onDeleteAlias: (id: number) => void;
  onDeletePhrase: (id: number) => void;
  onClearAllMemory: () => void;
  onAddSpeaker: (name: string, role: 'Owner' | 'Trusted Speaker') => void;
  onDeleteSpeaker: (id: string) => void;
  onClearAllData: () => void;
  onOpenOnboarding: () => void;
}

type SettingsPanel = 'memories' | 'calls' | 'storage' | 'identity' | 'tips' | null;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsView({
  settings,
  memories,
  aliases,
  phrases,
  speakers,
  onUpdateSettings,
  onAddMemory,
  onDeleteMemory,
  onDeleteAlias,
  onDeletePhrase,
  onClearAllMemory,
  onAddSpeaker,
  onDeleteSpeaker,
  onClearAllData,
  onOpenOnboarding,
}: SettingsViewProps) {
  const [panel, setPanel] = useState<SettingsPanel>(null);
  const [previewing, setPreviewing] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);
  const [wakeInput, setWakeInput] = useState(settings.customWakePhrase);
  const [wakeError, setWakeError] = useState<string | null>(null);
  const [newMemory, setNewMemory] = useState('');
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [newSpeakerName, setNewSpeakerName] = useState('');
  const [newSpeakerRole, setNewSpeakerRole] = useState<'Owner' | 'Trusted Speaker'>('Owner');

  const selectedCloud = CLOUD_VOICES.find((v) => v.id === settings.voiceEngine);

  const handlePreviewVoice = () => {
    setVoiceMsg(null);
    if (selectedCloud && selectedCloud.needsKey && !settings.cloudVoices[selectedCloud.id].apiKey.trim()) {
      setVoiceMsg(`Add your ${selectedCloud.name} API key first.`);
      return;
    }
    const voiceName = selectedCloud
      ? selectedCloud.name
      : (KOKORO_VOICES.find((v) => v.sid === settings.kokoroSpeaker)?.name ?? 'SIMON');
    setPreviewing(true);
    const ok = speakText(
      `Good evening. This is the ${voiceName} voice profile. All systems are ready when you are.`,
      {
        speed: settings.voiceSpeed,
        kokoroSpeaker: settings.kokoroSpeaker,
        onDone: () => setPreviewing(false),
      },
    );
    if (!ok) {
      setPreviewing(false);
      setVoiceMsg('Speech synthesis is not available in this browser.');
    }
  };

  const handleSaveWake = () => {
    const cleaned = normalizeWakePhrase(wakeInput);
    if (cleaned && !isValidWakePhrase(cleaned)) {
      setWakeError('Use English letters and spaces, up to 40 characters.');
      return;
    }
    setWakeError(null);
    onUpdateSettings({
      customWakePhrase:
        cleaned.toLowerCase() === DEFAULT_WAKE_PHRASE.toLowerCase() ? '' : cleaned,
    });
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMemory.trim();
    if (trimmed.length < 3) return;
    if (isSensitiveText(trimmed)) {
      setMemoryError(SENSITIVE_REFUSAL);
      return;
    }
    setMemoryError(null);
    onAddMemory(trimmed, false);
    setNewMemory('');
  };

  const storageRows = getLocalStorageBreakdown();
  const totalBytes = storageRows.reduce((sum, r) => sum + r.bytes, 0);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ivory">Settings</h1>
        <p className="mt-1 text-sm text-silver-dim">
          Configure voice, listening behavior, AI routing mode, memories, and local device controls.
        </p>
      </div>

      {/* Voice Section */}
      <section className="rounded-2xl border border-stroke bg-surface p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-gold" />
          <h2 className="text-base font-semibold text-ivory">Voice</h2>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl bg-obsidian p-1 border border-stroke">
          {(
            [
              { id: 'kokoro', label: 'Kokoro · on device' },
              ...CLOUD_VOICES.map((c) => ({ id: c.id, label: c.name })),
            ] as { id: VoiceEngineId; label: string }[]
          ).map((eng) => (
            <button
              key={eng.id}
              type="button"
              onClick={() => {
                setVoiceMsg(null);
                onUpdateSettings({ voiceEngine: eng.id });
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                settings.voiceEngine === eng.id
                  ? 'bg-gold text-gold-on'
                  : 'text-silver-dim hover:text-ivory'
              }`}
            >
              {eng.label}
            </button>
          ))}
        </div>

        {settings.voiceEngine === 'kokoro' ? (
          <div className="space-y-3">
            <p className="text-xs text-silver-dim">
              Choose a voice profile. In this browser, preview uses speech synthesis tuned to the matching accent and speed.
            </p>
            <div className="flex flex-wrap gap-2">
              {KOKORO_VOICES.map((v) => (
                <button
                  key={v.sid}
                  type="button"
                  onClick={() => onUpdateSettings({ kokoroSpeaker: v.sid })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    settings.kokoroSpeaker === v.sid
                      ? 'border-gold bg-gold-faint text-gold'
                      : 'border-stroke bg-obsidian text-silver hover:text-ivory'
                  }`}
                >
                  {v.name} · {v.shortAccent}
                </button>
              ))}
            </div>
          </div>
        ) : (
          selectedCloud && (
            <div className="space-y-3 rounded-xl border border-stroke bg-obsidian p-4">
              <p className="text-xs text-silver-dim">{selectedCloud.keyHint}</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-silver-dim mb-1">
                    {selectedCloud.needsKey ? 'API key' : 'API key (optional)'}
                  </label>
                  <input
                    type="password"
                    value={settings.cloudVoices[selectedCloud.id].apiKey}
                    onChange={(e) =>
                      onUpdateSettings({
                        cloudVoices: {
                          ...settings.cloudVoices,
                          [selectedCloud.id]: {
                            ...settings.cloudVoices[selectedCloud.id],
                            apiKey: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-stroke bg-surface px-3 py-2 font-mono text-xs text-ivory focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-silver-dim mb-1">Voice</label>
                  <input
                    type="text"
                    value={settings.cloudVoices[selectedCloud.id].voice}
                    onChange={(e) =>
                      onUpdateSettings({
                        cloudVoices: {
                          ...settings.cloudVoices,
                          [selectedCloud.id]: {
                            ...settings.cloudVoices[selectedCloud.id],
                            voice: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-stroke bg-surface px-3 py-2 text-xs text-ivory focus:border-gold focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-silver-dim">{selectedCloud.voiceHint}</p>
                </div>
                <div>
                  <label className="block text-xs text-silver-dim mb-1">Model</label>
                  <input
                    type="text"
                    value={settings.cloudVoices[selectedCloud.id].model}
                    onChange={(e) =>
                      onUpdateSettings({
                        cloudVoices: {
                          ...settings.cloudVoices,
                          [selectedCloud.id]: {
                            ...settings.cloudVoices[selectedCloud.id],
                            model: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-stroke bg-surface px-3 py-2 font-mono text-xs text-ivory focus:border-gold focus:outline-none"
                  />
                </div>
                {selectedCloud.editableUrl && (
                  <div>
                    <label className="block text-xs text-silver-dim mb-1">Server address</label>
                    <input
                      type="url"
                      value={settings.cloudVoices[selectedCloud.id].baseUrl}
                      onChange={(e) =>
                        onUpdateSettings({
                          cloudVoices: {
                            ...settings.cloudVoices,
                            [selectedCloud.id]: {
                              ...settings.cloudVoices[selectedCloud.id],
                              baseUrl: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-lg border border-stroke bg-surface px-3 py-2 font-mono text-xs text-ivory focus:border-gold focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          )
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2 border-t border-stroke/60">
          <div className="flex items-center gap-4 flex-1">
            <span className="text-xs font-medium text-silver-dim whitespace-nowrap font-mono tabular-nums">
              Speed {settings.voiceSpeed.toFixed(2)}×
            </span>
            <input
              type="range"
              min={0.7}
              max={1.5}
              step={0.05}
              value={settings.voiceSpeed}
              onChange={(e) => onUpdateSettings({ voiceSpeed: Number(e.target.value) })}
              className="flex-1 max-w-xs accent-gold"
            />
          </div>
          <button
            type="button"
            disabled={previewing}
            onClick={handlePreviewVoice}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-stroke bg-surface-high px-4 py-2 text-xs font-medium text-ivory hover:border-gold hover:text-gold disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" />
            {previewing ? 'Speaking…' : 'Preview voice'}
          </button>
        </div>

        {voiceMsg && <p className="text-xs text-warn">{voiceMsg}</p>}
      </section>

      {/* Assistant & AI Mode Section */}
      <section className="rounded-2xl border border-stroke bg-surface p-6 space-y-4">
        <h2 className="text-base font-semibold text-ivory">Assistant</h2>

        <div>
          <div className="text-xs font-medium text-silver-dim mb-2">Which AI answers</div>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-obsidian p-1 border border-stroke">
            {(['AUTO', 'ONLINE', 'OFFLINE'] as AiMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdateSettings({ aiMode: m })}
                className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                  settings.aiMode === m ? 'bg-gold text-gold-on' : 'text-silver-dim hover:text-ivory'
                }`}
              >
                {m === 'AUTO' ? 'Auto' : m === 'ONLINE' ? 'Online' : 'Offline'}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-silver-dim">
            {settings.aiMode === 'AUTO'
              ? 'SIMON uses OpenAI when internet access is available and falls back to local routing offline.'
              : settings.aiMode === 'ONLINE'
                ? 'Prefer OpenAI while online.'
                : 'Only local routing runs. Nothing leaves this browser.'}
          </p>
        </div>

        <div>
          <div className="text-xs font-medium text-silver-dim mb-2">Voice command language</div>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-obsidian p-1 border border-stroke">
            <button
              type="button"
              onClick={() => onUpdateSettings({ speechLanguage: 'en' })}
              className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                settings.speechLanguage === 'en' ? 'bg-gold text-gold-on' : 'text-silver-dim hover:text-ivory'
              }`}
            >
              English · offline
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ speechLanguage: 'hi' })}
              className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                settings.speechLanguage === 'hi' ? 'bg-gold text-gold-on' : 'text-silver-dim hover:text-ivory'
              }`}
            >
              Hindi / Hinglish
            </button>
          </div>
        </div>

        <div className="divide-y divide-stroke/70">
          <Toggle
            checked={settings.confirmSensitive}
            onChange={(v) => onUpdateSettings({ confirmSensitive: v })}
            label="Ask before calls and messages"
            description="Require confirmation before placing calls or drafting external messages."
          />
          <Toggle
            checked={settings.shareMemoryWithCloud}
            onChange={(v) => onUpdateSettings({ shareMemoryWithCloud: v })}
            label="Let cloud AI see my memories"
            description="Off by default so saved memories stay strictly on this device."
          />
          <Toggle
            checked={settings.rememberTasks}
            onChange={(v) => onUpdateSettings({ rememberTasks: v })}
            label="Remember what tasks I have done"
            description="Save the latest 100 tasks and their replay steps locally."
          />
          <Toggle
            checked={settings.embeddedRuntimeEnabled}
            onChange={(v) => onUpdateSettings({ embeddedRuntimeEnabled: v })}
            label="Use the on-device model built into SIMON"
            description="On Android, enables the bundled Qwen2.5 1.5B runtime when downloaded."
          />
          <Toggle
            checked={settings.downloadModelOnMobile}
            onChange={(v) => onUpdateSettings({ downloadModelOnMobile: v })}
            label="Allow the model download on mobile data"
            description="Off by default: waits for Wi-Fi."
          />
        </div>
      </section>

      {/* Listening Section */}
      <section className="rounded-2xl border border-stroke bg-surface p-6 space-y-4">
        <h2 className="text-base font-semibold text-ivory">Listening</h2>

        <div className="rounded-xl border border-stroke bg-obsidian p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="wake-phrase" className="text-xs font-medium text-ivory">
              Wake phrase · {settings.customWakePhrase || DEFAULT_WAKE_PHRASE}
            </label>
          </div>
          <div className="flex gap-2">
            <input
              id="wake-phrase"
              type="text"
              maxLength={40}
              value={wakeInput}
              onChange={(e) => setWakeInput(e.target.value)}
              placeholder={DEFAULT_WAKE_PHRASE}
              className="flex-1 rounded-lg border border-stroke bg-surface px-3 py-2 text-xs text-ivory focus:border-gold focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveWake}
              className="rounded-lg bg-gold px-3.5 py-2 text-xs font-medium text-gold-on hover:bg-gold/90 cursor-pointer"
            >
              Save
            </button>
          </div>
          {wakeError && <p className="text-xs text-danger">{wakeError}</p>}
        </div>

        <div className="divide-y divide-stroke/70">
          <Toggle
            checked={settings.wakeWordEnabled}
            onChange={(v) => onUpdateSettings({ wakeWordEnabled: v })}
            label="Listen for the wake word"
          />
          <Toggle
            checked={settings.startOnBoot}
            onChange={(v) => onUpdateSettings({ startOnBoot: v })}
            label="Start when the device turns on"
          />
          <Toggle
            checked={settings.interruptByTalking}
            onChange={(v) => onUpdateSettings({ interruptByTalking: v })}
            label="Interrupt by talking"
            description="Talk over SIMON, or say stop, and it stops speaking and listens."
          />
          <Toggle
            checked={settings.followUp}
            onChange={(v) => onUpdateSettings({ followUp: v })}
            label="Keep listening after replies"
            description="For a few seconds after answering, carry on without repeating the wake word."
          />
        </div>
      </section>

      {/* About you & Interface */}
      <section className="rounded-2xl border border-stroke bg-surface p-6 space-y-4">
        <h2 className="text-base font-semibold text-ivory">About you & interface</h2>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-silver-dim mb-1">
              Things SIMON should know about you
            </label>
            <textarea
              rows={2}
              value={settings.personalNotes}
              onChange={(e) => onUpdateSettings({ personalNotes: e.target.value })}
              placeholder='e.g. My wife is saved as "Amaka" in WhatsApp'
              className="w-full rounded-xl border border-stroke bg-obsidian p-3 text-xs text-ivory placeholder:text-silver-dim/60 focus:border-gold focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-silver-dim">Tips for apps</label>
              <button
                type="button"
                onClick={() => setPanel('tips')}
                className="text-xs text-gold hover:underline cursor-pointer"
              >
                View built-in tips
              </button>
            </div>
            <textarea
              rows={2}
              value={settings.appTips}
              onChange={(e) => onUpdateSettings({ appTips: e.target.value })}
              placeholder="One per line, e.g. WhatsApp: the search icon is at the top right"
              className="w-full rounded-xl border border-stroke bg-obsidian p-3 text-xs text-ivory placeholder:text-silver-dim/60 focus:border-gold focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-1">
            <label htmlFor="max-steps" className="text-sm font-medium text-ivory">
              Max steps per task
            </label>
            <input
              id="max-steps"
              type="number"
              min={5}
              max={200}
              value={settings.maxSteps}
              onChange={(e) =>
                onUpdateSettings({
                  maxSteps: Math.max(5, Math.min(200, Number(e.target.value) || 40)),
                })
              }
              className="w-20 rounded-lg border border-stroke bg-obsidian px-3 py-1.5 text-center font-mono text-xs tabular-nums text-ivory focus:border-gold focus:outline-none"
            />
          </div>
        </div>

        <div className="divide-y divide-stroke/70">
          <Toggle
            checked={settings.showIsland}
            onChange={(v) => onUpdateSettings({ showIsland: v })}
            label="Show task island"
            description="Show the task island at the top while SIMON listens, speaks, or works."
          />
          <Toggle
            checked={settings.showBubble}
            onChange={(v) => onUpdateSettings({ showBubble: v })}
            label="Show floating bubble"
            description="Show a draggable orb at the edge of the screen for quick voice commands."
          />
          <Toggle
            checked={settings.allowScreenshots}
            onChange={(v) => onUpdateSettings({ allowScreenshots: v })}
            label="Let vision models see screenshots"
          />
        </div>
      </section>

      {/* Secondary tools matching SettingsFragment.kt */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setPanel('memories')}
          className="flex items-center justify-between rounded-xl border border-stroke bg-surface px-4 py-3.5 text-left hover:border-gold transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm font-medium text-ivory">Memories</div>
            <div className="text-xs text-silver-dim tabular-nums">
              {memories.length} notes · {aliases.length} aliases · {phrases.length} phrases
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPanel('calls')}
          className="flex items-center justify-between rounded-xl border border-stroke bg-surface px-4 py-3.5 text-left hover:border-gold transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm font-medium text-ivory">Call assistant settings</div>
            <div className="text-xs text-silver-dim">
              Auto-answer: {settings.callAssistant.autoAnswerEnabled ? 'On' : 'Off'}
            </div>
          </div>
          <PhoneCall className="h-4 w-4 text-silver-dim" />
        </button>

        <button
          type="button"
          onClick={() => setPanel('storage')}
          className="flex items-center justify-between rounded-xl border border-stroke bg-surface px-4 py-3.5 text-left hover:border-gold transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm font-medium text-ivory">Storage manager</div>
            <div className="text-xs text-silver-dim font-mono tabular-nums">
              {formatBytes(totalBytes)} local storage used
            </div>
          </div>
          <HardDrive className="h-4 w-4 text-silver-dim" />
        </button>

        <button
          type="button"
          onClick={() => setPanel('identity')}
          className="flex items-center justify-between rounded-xl border border-stroke bg-surface px-4 py-3.5 text-left hover:border-gold transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm font-medium text-ivory">Voice identity</div>
            <div className="text-xs text-silver-dim tabular-nums">
              {speakers.length} registered {speakers.length === 1 ? 'speaker' : 'speakers'}
            </div>
          </div>
          <UserCheck className="h-4 w-4 text-silver-dim" />
        </button>
      </section>

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onOpenOnboarding}
          className="inline-flex items-center gap-2 rounded-xl border border-stroke bg-surface px-5 py-2.5 text-xs font-medium text-ivory hover:border-gold hover:text-gold transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Run the setup walkthrough again
        </button>
      </div>

      {/* Modal Panels */}
      {panel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-stroke bg-surface p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stroke pb-4">
              <h2 className="text-lg font-semibold text-ivory">
                {panel === 'memories'
                  ? 'Memories'
                  : panel === 'calls'
                    ? 'Call assistant settings'
                    : panel === 'storage'
                      ? 'Storage manager'
                      : panel === 'identity'
                        ? 'Voice identity'
                        : 'Built-in app tips'}
              </h2>
              <button
                type="button"
                onClick={() => setPanel(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-silver-dim hover:bg-surface-high hover:text-ivory cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {panel === 'memories' && (
              <div className="mt-4 space-y-4">
                <p className="text-xs text-silver-dim">
                  Things you asked SIMON to remember and app names you taught it. Passwords, OTPs, and card numbers are rejected automatically.
                </p>

                <form onSubmit={handleAddMemory} className="flex gap-2">
                  <input
                    type="text"
                    value={newMemory}
                    onChange={(e) => setNewMemory(e.target.value)}
                    placeholder="Add a note for SIMON to remember…"
                    className="flex-1 rounded-xl border border-stroke bg-obsidian px-3 py-2 text-xs text-ivory focus:border-gold focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl bg-gold px-3.5 py-2 text-xs font-medium text-gold-on hover:bg-gold/90 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </form>
                {memoryError && <p className="text-xs text-danger">{memoryError}</p>}

                {memories.length === 0 && aliases.length === 0 && phrases.length === 0 ? (
                  <p className="py-8 text-center text-xs text-silver-dim">
                    Nothing saved yet. Try saying: “Wake up Simon, remember that I prefer short answers.”
                  </p>
                ) : (
                  <div className="divide-y divide-stroke">
                    {memories.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <div className="text-xs text-ivory">{m.text}</div>
                          <div className="text-[11px] text-silver-dim">
                            {m.style ? 'How to answer' : 'Note'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteMemory(m.id)}
                          className="p-1.5 text-silver-dim hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {aliases.map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <div className="text-xs text-ivory">
                            “{a.phrase}” opens {a.target}
                          </div>
                          <div className="text-[11px] text-silver-dim">App name alias</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAlias(a.id)}
                          className="p-1.5 text-silver-dim hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {phrases.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <div className="text-xs text-ivory">
                            “{p.phrase}” means “{p.meaning}”
                          </div>
                          <div className="text-[11px] text-silver-dim">Phrase correction</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeletePhrase(p.id)}
                          className="p-1.5 text-silver-dim hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {(memories.length > 0 || aliases.length > 0 || phrases.length > 0) && (
                  <button
                    type="button"
                    onClick={onClearAllMemory}
                    className="text-xs font-medium text-danger hover:underline cursor-pointer"
                  >
                    Delete everything
                  </button>
                )}
              </div>
            )}

            {panel === 'calls' && (
              <div className="mt-4 space-y-4">
                <p className="text-xs leading-relaxed text-silver-dim">
                  Auto-answer is off by default. SIMON never records calls and never represents itself as the account owner. These controls sync to the Android companion policy.
                </p>
                <div className="divide-y divide-stroke/70">
                  <Toggle
                    checked={settings.callAssistant.autoAnswerEnabled}
                    onChange={(v) =>
                      onUpdateSettings({
                        callAssistant: { ...settings.callAssistant, autoAnswerEnabled: v },
                      })
                    }
                    label="Enable auto-answer"
                  />
                  <Toggle
                    checked={settings.callAssistant.answerOnlyWhenScreenLocked}
                    onChange={(v) =>
                      onUpdateSettings({
                        callAssistant: {
                          ...settings.callAssistant,
                          answerOnlyWhenScreenLocked: v,
                        },
                      })
                    }
                    label="Answer only when screen is locked"
                  />
                </div>
                <div className="flex items-center justify-between gap-4 pt-2">
                  <span className="text-xs font-medium text-ivory font-mono tabular-nums">
                    Delay: {settings.callAssistant.autoAnswerDelaySeconds}s
                  </span>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    value={settings.callAssistant.autoAnswerDelaySeconds}
                    onChange={(e) =>
                      onUpdateSettings({
                        callAssistant: {
                          ...settings.callAssistant,
                          autoAnswerDelaySeconds: Number(e.target.value),
                        },
                      })
                    }
                    className="flex-1 max-w-[200px] accent-gold"
                  />
                </div>
              </div>
            )}

            {panel === 'storage' && (
              <div className="mt-4 space-y-4">
                <p className="text-xs text-silver-dim">
                  Review local browser storage used by SIMON AI. Nothing is deleted automatically.
                </p>
                <div className="divide-y divide-stroke rounded-xl border border-stroke bg-obsidian px-4">
                  {storageRows.map((row) => (
                    <div key={row.key} className="flex items-center justify-between py-3 text-xs">
                      <span className="text-ivory">{row.label}</span>
                      <span className="font-mono tabular-nums text-silver-dim">
                        {formatBytes(row.bytes)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between py-3 text-xs font-semibold">
                    <span className="text-ivory">Total</span>
                    <span className="font-mono tabular-nums text-gold">
                      {formatBytes(totalBytes)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setPanel(null);
                  }}
                  className="text-xs font-medium text-danger hover:underline cursor-pointer"
                >
                  Clear all local SIMON data
                </button>
              </div>
            )}

            {panel === 'identity' && (
              <div className="mt-4 space-y-4">
                <p className="text-xs leading-relaxed text-silver-dim">
                  Register consenting speakers by name. Voice matching is not device authentication and unknown voices are reported as unknown.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newSpeakerName.trim()) return;
                    onAddSpeaker(newSpeakerName.trim(), newSpeakerRole);
                    setNewSpeakerName('');
                  }}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="text"
                    value={newSpeakerName}
                    onChange={(e) => setNewSpeakerName(e.target.value)}
                    placeholder="Speaker name"
                    className="flex-1 rounded-xl border border-stroke bg-obsidian px-3 py-2 text-xs text-ivory focus:border-gold focus:outline-none"
                  />
                  <select
                    value={newSpeakerRole}
                    onChange={(e) =>
                      setNewSpeakerRole(e.target.value as 'Owner' | 'Trusted Speaker')
                    }
                    className="rounded-xl border border-stroke bg-obsidian px-3 py-2 text-xs text-ivory focus:border-gold focus:outline-none"
                  >
                    <option value="Owner">Owner</option>
                    <option value="Trusted Speaker">Trusted Speaker</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-xl bg-gold px-4 py-2 text-xs font-medium text-gold-on hover:bg-gold/90 cursor-pointer"
                  >
                    Register
                  </button>
                </form>

                {speakers.length === 0 ? (
                  <p className="py-6 text-center text-xs text-silver-dim">
                    No speakers registered yet.
                  </p>
                ) : (
                  <div className="divide-y divide-stroke">
                    {speakers.map((s) => (
                      <div key={s.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <div className="text-sm font-medium text-ivory">{s.name}</div>
                          <div className="text-xs text-silver-dim">
                            {s.role} · Enrolled {new Date(s.enrolledAt).toLocaleDateString()}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteSpeaker(s.id)}
                          className="p-1.5 text-silver-dim hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {panel === 'tips' && (
              <div className="mt-4 space-y-4">
                {BUILT_IN_APP_TIPS.map((entry) => (
                  <div key={entry.app} className="border-b border-stroke/60 pb-3 last:border-b-0">
                    <div className="text-sm font-medium text-ivory">{entry.app}</div>
                    <ul className="mt-1 space-y-1 text-xs leading-relaxed text-silver-dim list-disc list-inside">
                      {entry.tips.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

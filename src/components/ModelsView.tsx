import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Toggle } from './Toggle';
import { testOpenAiConnection } from '../lib/ai';
import { ModelProfile, PROVIDERS, ProviderId, SimonSettings } from '../lib/types';

interface ModelsViewProps {
  settings: SimonSettings;
  onUpdateSettings: (patch: Partial<SimonSettings>) => void;
}

export function ModelsView({ settings, onUpdateSettings }: ModelsViewProps) {
  const [editing, setEditing] = useState<ModelProfile | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ordered = [...settings.profiles].sort((a, b) => {
    if (a.id === settings.primaryId) return -1;
    if (b.id === settings.primaryId) return 1;
    return 0;
  });

  const missingProviders = PROVIDERS.filter(
    (p) => !settings.profiles.some((prof) => prof.providerId === p.id),
  );

  const openAdd = (providerId?: ProviderId) => {
    const preset = PROVIDERS.find((p) => p.id === (providerId ?? missingProviders[0]?.id ?? 'openai'))!;
    setTestResult(null);
    setError(null);
    setEditing({
      id: `m-${Date.now()}`,
      name: preset.id === 'openai' ? 'OpenAI' : 'SIMON Local',
      providerId: preset.id,
      baseUrl: preset.defaultBaseUrl,
      apiKey: '',
      model: preset.defaultModel,
      effort: 'medium',
    });
  };

  const openEdit = (profile: ModelProfile) => {
    setTestResult(null);
    setError(null);
    setEditing({ ...profile });
  };

  const handleProviderSwitch = (providerId: ProviderId) => {
    if (!editing) return;
    const preset = PROVIDERS.find((p) => p.id === providerId)!;
    setTestResult(null);
    setEditing({
      ...editing,
      providerId,
      name: preset.id === 'openai' ? 'OpenAI' : 'SIMON Local',
      baseUrl: preset.defaultBaseUrl,
      model: preset.defaultModel,
      apiKey: preset.id === 'lmstudio' ? '' : editing.apiKey,
    });
  };

  const handleSave = () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      setError('Enter a name for this connection.');
      return;
    }
    if (!editing.model.trim()) {
      setError('Enter the model ID.');
      return;
    }
    const nextProfiles = [
      ...settings.profiles.filter(
        (p) => p.id !== editing.id && p.providerId !== editing.providerId,
      ),
      { ...editing, name: editing.name.trim(), model: editing.model.trim() },
    ];
    const nextPrimary = settings.primaryId && nextProfiles.some((p) => p.id === settings.primaryId)
      ? settings.primaryId
      : editing.id;
    onUpdateSettings({ profiles: nextProfiles, primaryId: nextPrimary });
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    const nextProfiles = settings.profiles.filter((p) => p.id !== id);
    const nextPrimary =
      settings.primaryId === id ? (nextProfiles[0]?.id ?? null) : settings.primaryId;
    onUpdateSettings({ profiles: nextProfiles, primaryId: nextPrimary });
    setEditing(null);
  };

  const handleTest = async () => {
    if (!editing) return;
    setTesting(true);
    setTestResult(null);
    const res = await testOpenAiConnection(editing);
    setTestResult(res);
    setTesting(false);
  };

  const editingPreset = editing
    ? PROVIDERS.find((p) => p.id === editing.providerId) ?? PROVIDERS[0]
    : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ivory">SIMON Brain</h1>
        <p className="mt-1 text-sm text-silver-dim leading-relaxed max-w-2xl">
          Connect OpenAI for online intelligence and SIMON Local for private, on-device routing. SIMON switches between them according to your connection and selected mode.
        </p>
      </div>

      {ordered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stroke bg-surface p-10 text-center">
          <h2 className="text-base font-semibold text-ivory">No models yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-silver-dim">
            Connect an OpenAI API model for online use, or add SIMON Local to route instant commands, routines, and memories privately on this device.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => openAdd('openai')}
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-sm font-medium text-gold-on hover:bg-gold/90 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Connect OpenAI
            </button>
            <button
              type="button"
              onClick={() => openAdd('lmstudio')}
              className="inline-flex items-center gap-2 rounded-xl border border-stroke bg-surface-high px-4 py-2.5 text-sm font-medium text-ivory hover:border-gold transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add SIMON Local
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {ordered.map((profile) => {
            const preset = PROVIDERS.find((p) => p.id === profile.providerId) ?? PROVIDERS[0];
            const isOpenAi = profile.providerId === 'openai';
            const isPrimary = profile.id === settings.primaryId;

            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => openEdit(profile)}
                className={`flex w-full items-center justify-between gap-4 rounded-2xl border bg-surface p-5 text-left transition-colors hover:bg-surface-high/60 cursor-pointer ${
                  isOpenAi ? 'border-gold/70' : 'border-stroke'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-high border border-stroke font-semibold text-ivory">
                    {profile.name.charAt(0).toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-base font-semibold text-ivory">
                        {profile.name}
                      </span>
                      {isPrimary && (
                        <span className="text-xs text-gold">· Primary</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-silver-dim truncate">
                      {preset.roleLabel} · {preset.label} · {profile.model}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-silver-dim shrink-0">Edit</span>
              </button>
            );
          })}
        </div>
      )}

      {missingProviders.length > 0 && ordered.length > 0 && (
        <button
          type="button"
          onClick={() => openAdd(missingProviders[0].id)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stroke bg-surface-high py-3 text-sm font-medium text-ivory hover:border-gold hover:text-gold transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add {missingProviders[0].label}
        </button>
      )}

      <div className="rounded-2xl border border-stroke bg-surface px-5 py-2">
        <Toggle
          checked={settings.fallbackEnabled}
          onChange={(v) => onUpdateSettings({ fallbackEnabled: v })}
          label="Use the second connection if needed"
          description="When automatic routing is enabled, SIMON can use the other ready connection if the preferred one is unavailable."
        />
      </div>

      {/* Model Editor Modal */}
      {editing && editingPreset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Edit model"
        >
          <div className="w-full max-w-lg rounded-2xl border border-stroke bg-surface p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stroke pb-4">
              <h2 className="text-lg font-semibold text-ivory">
                {settings.profiles.some((p) => p.id === editing.id) ? 'Edit model' : 'Add connection'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-silver-dim hover:bg-surface-high hover:text-ivory cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="text-xs font-medium text-silver-dim mb-2">Provider</div>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-obsidian p-1 border border-stroke">
                  {PROVIDERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleProviderSwitch(p.id)}
                      className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        editing.providerId === p.id
                          ? 'bg-gold text-gold-on'
                          : 'text-silver-dim hover:text-ivory'
                      }`}
                    >
                      {p.id === 'openai' ? 'OpenAI' : 'SIMON Local'}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-silver-dim">
                  {editingPreset.helpText}
                </p>
              </div>

              <div>
                <label className="block text-xs text-silver-dim mb-1">Name (shown in the app)</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full rounded-xl border border-stroke bg-obsidian px-3.5 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-silver-dim mb-1">Model ID</label>
                <input
                  type="text"
                  value={editing.model}
                  onChange={(e) => setEditing({ ...editing, model: e.target.value })}
                  className="w-full rounded-xl border border-stroke bg-obsidian px-3.5 py-2.5 font-mono text-xs text-ivory focus:border-gold focus:outline-none"
                />
              </div>

              {editingPreset.needsKey && (
                <div>
                  <label className="block text-xs text-silver-dim mb-1">API key</label>
                  <input
                    type="password"
                    autoComplete="off"
                    value={editing.apiKey}
                    onChange={(e) => setEditing({ ...editing, apiKey: e.target.value })}
                    placeholder="Paste your API key"
                    className="w-full rounded-xl border border-stroke bg-obsidian px-3.5 py-2.5 font-mono text-xs text-ivory focus:border-gold focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-silver-dim">
                    Stored only in this browser&apos;s local storage and sent directly to OpenAI when testing or running online prompts.
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-stroke bg-obsidian p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ivory">Test</span>
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleTest}
                    className="rounded-lg border border-stroke bg-surface-high px-3 py-1.5 text-xs font-medium text-ivory hover:border-gold hover:text-gold disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {testing ? 'Testing…' : 'Test connection'}
                  </button>
                </div>
                {testResult && (
                  <p className={`text-xs leading-relaxed ${testResult.ok ? 'text-ok' : 'text-danger'}`}>
                    {testResult.message}
                  </p>
                )}
              </div>

              {error && <p className="text-xs text-danger">{error}</p>}

              <div className="flex items-center justify-between pt-2">
                {settings.profiles.some((p) => p.id === editing.id) ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(editing.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-danger hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete model
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-stroke text-ivory hover:bg-surface-high cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="px-4 py-2 text-xs font-medium rounded-lg bg-gold text-gold-on hover:bg-gold/90 cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

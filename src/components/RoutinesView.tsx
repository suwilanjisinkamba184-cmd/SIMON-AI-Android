import { useState } from 'react';
import { ArrowDown, ArrowUp, Play, Plus, Trash2, X } from 'lucide-react';
import { routineKey } from '../lib/store';
import { ROUTINE_APP_CHOICES, Routine, RoutineStep } from '../lib/types';

interface RoutinesViewProps {
  routines: Routine[];
  onSaveRoutine: (routine: Routine) => void;
  onDeleteRoutine: (id: string) => void;
  onRunRoutine: (routine: Routine) => void;
}

const MAX_STEPS = 5;

function stepLabel(step: RoutineStep): string {
  if (step.type === 'volume') return `Set media volume to ${step.percent}%`;
  if (step.type === 'timer') return `Start a timer for ${step.minutes} min`;
  return `Open ${step.label}`;
}

export function RoutinesView({
  routines,
  onSaveRoutine,
  onDeleteRoutine,
  onRunRoutine,
}: RoutinesViewProps) {
  const [editing, setEditing] = useState<Routine | null>(null);
  const [stepDraftType, setStepDraftType] = useState<'volume' | 'timer' | 'app'>('volume');
  const [volumeVal, setVolumeVal] = useState(20);
  const [timerVal, setTimerVal] = useState(25);
  const [appIdx, setAppIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Routine | null>(null);

  const openNew = () => {
    setError(null);
    setEditing({
      id: `r-${Date.now()}`,
      name: '',
      steps: [],
    });
  };

  const openEdit = (r: Routine) => {
    setError(null);
    setEditing({
      ...r,
      steps: r.steps.map((s) => ({ ...s })),
    });
  };

  const addStep = () => {
    if (!editing || editing.steps.length >= MAX_STEPS) return;
    let next: RoutineStep;
    if (stepDraftType === 'volume') {
      const p = Math.max(0, Math.min(100, Number(volumeVal) || 0));
      next = { type: 'volume', percent: p };
    } else if (stepDraftType === 'timer') {
      const m = Math.max(1, Math.min(1440, Number(timerVal) || 1));
      next = { type: 'timer', minutes: m };
    } else {
      const app = ROUTINE_APP_CHOICES[appIdx] ?? ROUTINE_APP_CHOICES[0];
      next = { type: 'app', label: app.label, pkg: app.pkg };
    }
    setEditing({ ...editing, steps: [...editing.steps, next] });
    setError(null);
  };

  const moveStep = (index: number, dir: -1 | 1) => {
    if (!editing) return;
    const target = index + dir;
    if (target < 0 || target >= editing.steps.length) return;
    const copy = [...editing.steps];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setEditing({ ...editing, steps: copy });
  };

  const removeStep = (index: number) => {
    if (!editing) return;
    setEditing({ ...editing, steps: editing.steps.filter((_, i) => i !== index) });
  };

  const handleSave = () => {
    if (!editing) return;
    const cleanName = editing.name.trim();
    if (!cleanName) {
      setError('Enter a name you can say to SIMON.');
      return;
    }
    if (cleanName.length > 60) {
      setError('Routine name must be 60 characters or fewer.');
      return;
    }
    if (editing.steps.length === 0) {
      setError('Add at least one action.');
      return;
    }
    const key = routineKey(cleanName);
    const duplicate = routines.some((r) => r.id !== editing.id && routineKey(r.name) === key);
    if (duplicate) {
      setError('Another routine already uses that name.');
      return;
    }
    onSaveRoutine({ ...editing, name: cleanName });
    setEditing(null);
    setError(null);
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ivory">Routines</h1>
          <p className="mt-1 text-sm text-silver-dim">
            Arrange up to five local actions and run them by name on Home or by voice.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-sm font-medium text-gold-on hover:bg-gold/90 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Create your own
        </button>
      </div>

      {/* Saved routines list */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {routines.map((r) => (
          <div
            key={r.id}
            className="flex flex-col justify-between rounded-2xl border border-stroke bg-surface p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openEdit(r)}
                  className="text-left group cursor-pointer min-w-0"
                >
                  <h2 className="text-base font-semibold text-ivory group-hover:text-gold transition-colors truncate">
                    {r.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-silver-dim tabular-nums">
                    {r.steps.length} {r.steps.length === 1 ? 'action' : 'actions'} · Edit routine
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(r)}
                  aria-label={`Delete ${r.name}`}
                  className="rounded-lg p-2 text-silver-dim hover:bg-danger/15 hover:text-danger transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2 border-t border-stroke/60 pt-3 text-xs text-silver tabular-nums">
                {r.steps.map((step, i) => (
                  <li key={i}>
                    {i + 1}. {stepLabel(step)}
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRunRoutine(r)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-high border border-stroke px-4 py-2 text-xs font-medium text-ivory hover:border-gold hover:text-gold transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Run {r.name}
              </button>
              <button
                type="button"
                onClick={() => openEdit(r)}
                className="rounded-xl border border-stroke px-4 py-2 text-xs font-medium text-silver-dim hover:bg-surface-high hover:text-ivory transition-colors cursor-pointer"
              >
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Routine Editor Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Edit routine"
        >
          <div className="w-full max-w-lg rounded-2xl border border-stroke bg-surface p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stroke pb-4">
              <h2 className="text-lg font-semibold text-ivory">
                {routines.some((r) => r.id === editing.id) ? `Edit ${editing.name || 'routine'}` : 'Create routine'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="rounded-lg p-1.5 text-silver-dim hover:bg-surface-high hover:text-ivory cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-5">
              <div>
                <label htmlFor="routine-name" className="block text-xs font-medium text-silver-dim mb-1.5">
                  Routine name
                </label>
                <input
                  id="routine-name"
                  type="text"
                  maxLength={60}
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g. Study time, Morning focus"
                  className="w-full rounded-xl border border-stroke bg-obsidian px-3.5 py-2.5 text-sm text-ivory placeholder:text-silver-dim/60 focus:border-gold focus:outline-none"
                />
              </div>

              {/* Current steps */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-silver-dim">
                    Actions ({editing.steps.length} of {MAX_STEPS})
                  </span>
                </div>
                {editing.steps.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-stroke px-4 py-4 text-center text-xs text-silver-dim">
                    Add at least one action below.
                  </p>
                ) : (
                  <div className="divide-y divide-stroke rounded-xl border border-stroke bg-obsidian">
                    {editing.steps.map((step, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                        <span className="text-xs text-ivory tabular-nums truncate">
                          {i + 1}. {stepLabel(step)}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={i === 0}
                            onClick={() => moveStep(i, -1)}
                            aria-label="Move up"
                            className="p-1.5 rounded text-silver-dim hover:bg-surface-high hover:text-ivory disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={i === editing.steps.length - 1}
                            onClick={() => moveStep(i, 1)}
                            aria-label="Move down"
                            className="p-1.5 rounded text-silver-dim hover:bg-surface-high hover:text-ivory disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStep(i)}
                            aria-label="Remove step"
                            className="p-1.5 rounded text-silver-dim hover:bg-danger/15 hover:text-danger cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add action */}
              {editing.steps.length < MAX_STEPS && (
                <div className="rounded-xl border border-stroke bg-obsidian/60 p-4 space-y-3">
                  <div className="text-xs font-medium text-silver-dim">Add action</div>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-surface p-1">
                    {(['volume', 'timer', 'app'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setStepDraftType(t)}
                        className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          stepDraftType === t
                            ? 'bg-gold text-gold-on'
                            : 'text-silver-dim hover:text-ivory'
                        }`}
                      >
                        {t === 'volume' ? 'Volume' : t === 'timer' ? 'Timer' : 'Open app'}
                      </button>
                    ))}
                  </div>

                  {stepDraftType === 'volume' && (
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={volumeVal}
                        onChange={(e) => setVolumeVal(Number(e.target.value))}
                        className="flex-1 accent-gold"
                      />
                      <span className="w-12 text-right font-mono text-xs tabular-nums text-ivory">
                        {volumeVal}%
                      </span>
                    </div>
                  )}

                  {stepDraftType === 'timer' && (
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        value={timerVal}
                        onChange={(e) => setTimerVal(Number(e.target.value))}
                        className="w-24 rounded-lg border border-stroke bg-surface px-3 py-1.5 font-mono text-xs tabular-nums text-ivory focus:border-gold focus:outline-none"
                      />
                      <span className="text-xs text-silver-dim">minutes (1–1440)</span>
                    </div>
                  )}

                  {stepDraftType === 'app' && (
                    <select
                      value={appIdx}
                      onChange={(e) => setAppIdx(Number(e.target.value))}
                      className="w-full rounded-lg border border-stroke bg-surface px-3 py-2 text-xs text-ivory focus:border-gold focus:outline-none"
                    >
                      {ROUTINE_APP_CHOICES.map((app, idx) => (
                        <option key={app.pkg} value={idx}>
                          {app.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={addStep}
                    className="w-full rounded-lg border border-stroke bg-surface-high py-2 text-xs font-medium text-ivory hover:border-gold hover:text-gold transition-colors cursor-pointer"
                  >
                    Add action to routine
                  </button>
                </div>
              )}

              {error && <p className="text-xs text-danger">{error}</p>}

              <div className="flex items-center justify-end gap-2 pt-2">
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
                  Preview and save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-stroke bg-surface p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-ivory">
              Delete the routine “{deleteTarget.name}”?
            </h2>
            <p className="mt-2 text-xs text-silver-dim">
              This removes the routine from this device.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-stroke text-ivory hover:bg-surface-high cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRoutine(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-danger text-white hover:bg-danger/90 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ChevronLeft, ChevronRight, History, Trash2, X } from 'lucide-react';
import { TaskRecord } from '../lib/types';

interface TaskHistoryModalProps {
  open: boolean;
  tasks: TaskRecord[];
  onClose: () => void;
  onDeleteTask: (id: number) => void;
  onClearAll: () => void;
}

export function TaskHistoryModal({
  open,
  tasks,
  onClose,
  onDeleteTask,
  onClearAll,
}: TaskHistoryModalProps) {
  const [selected, setSelected] = useState<TaskRecord | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const currentStep = selected?.steps[stepIdx] ?? '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Task history"
    >
      <div className="w-full max-w-xl rounded-2xl border border-stroke bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-stroke pb-4">
          <div>
            <h2 className="text-lg font-semibold text-ivory">
              {selected ? 'Task replay' : 'Task history'}
            </h2>
            <p className="mt-1 text-xs text-silver-dim">
              {selected
                ? selected.title
                : 'Select a task to review each recorded step. The latest 100 tasks stay on this device.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setStepIdx(0);
              onClose();
            }}
            aria-label="Close task history"
            className="rounded-lg p-2 text-silver-dim hover:bg-surface-high hover:text-ivory transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {selected ? (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-silver-dim mb-3">
              <span>
                {selected.state} ·{' '}
                {new Date(selected.createdAt).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
              {selected.steps.length > 0 && (
                <span className="font-mono tabular-nums text-ivory">
                  Step {stepIdx + 1} of {selected.steps.length}
                </span>
              )}
            </div>

            <div className="min-h-[120px] rounded-xl border border-stroke bg-obsidian p-4 text-sm leading-relaxed text-ivory">
              {selected.steps.length > 0 ? currentStep : 'No steps were recorded for this task.'}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setStepIdx(0);
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-stroke text-ivory hover:bg-surface-high transition-colors cursor-pointer"
              >
                Back to list
              </button>

              {selected.steps.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-stroke text-ivory hover:bg-surface-high disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={stepIdx >= selected.steps.length - 1}
                    onClick={() => setStepIdx((i) => Math.min(selected.steps.length - 1, i + 1))}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg bg-gold text-gold-on hover:bg-gold/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4">
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <History className="h-8 w-8 text-silver-dim/60 mb-3" />
                <p className="text-sm text-ivory">No tasks saved yet.</p>
                <p className="mt-1 text-xs text-silver-dim">
                  Run a command or routine on Home to record steps for replay.
                </p>
              </div>
            ) : (
              <div className="max-h-[340px] divide-y divide-stroke overflow-y-auto">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-surface-high/40 px-2 rounded-lg transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(task);
                        setStepIdx(0);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="truncate text-sm font-medium text-ivory">{task.title}</div>
                      <div className="mt-0.5 text-xs text-silver-dim tabular-nums">
                        {task.state} · {task.steps.length}{' '}
                        {task.steps.length === 1 ? 'step' : 'steps'} ·{' '}
                        {new Date(task.createdAt).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                      className="rounded-lg p-2 text-silver-dim hover:bg-danger/15 hover:text-danger transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {tasks.length > 0 && (
              <div className="mt-4 flex items-center justify-between border-t border-stroke pt-4">
                {confirmClear ? (
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="text-xs text-danger">Delete all saved tasks and their steps?</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stroke text-ivory hover:bg-surface-high cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAll();
                          setConfirmClear(false);
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-danger text-white hover:bg-danger/90 cursor-pointer"
                      >
                        Clear all
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-xs font-medium text-danger hover:underline cursor-pointer"
                  >
                    Clear task history
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

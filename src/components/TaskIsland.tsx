import { useState } from 'react';
import { Square, X } from 'lucide-react';
import { AssistantPhase } from '../lib/types';

interface TaskIslandProps {
  visible: boolean;
  phase: AssistantPhase;
  status: string;
  steps: string[];
  onStop: () => void;
  onOpenHome: () => void;
}

export function TaskIsland({ visible, phase, status, steps, onStop, onOpenHome }: TaskIslandProps) {
  const [expanded, setExpanded] = useState(false);

  if (!visible || (phase !== 'LISTENING' && phase !== 'WORKING' && phase !== 'SPEAKING')) {
    return null;
  }

  const label =
    phase === 'LISTENING' ? 'Listening' : phase === 'SPEAKING' ? 'Speaking' : 'Working';

  const borderClass =
    phase === 'SPEAKING'
      ? 'border-gold/70'
      : phase === 'WORKING'
        ? 'border-warn/60'
        : 'border-ivory/25';

  return (
    <div className="island-enter fixed top-3 left-1/2 z-50 -translate-x-1/2 w-[min(92vw,420px)]">
      <div
        className={`bg-[#050607]/95 backdrop-blur-md border ${borderClass} shadow-2xl shadow-black/70 transition-all duration-200 ${
          expanded ? 'rounded-2xl p-4' : 'rounded-full px-4 py-2'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer"
          >
            <span className="flex items-center gap-[3px] h-4 shrink-0" aria-hidden="true">
              {[0, 140, 280, 90].map((delay, i) => (
                <span
                  key={i}
                  className={`sound-bar block w-[2.5px] rounded-full ${
                    phase === 'WORKING'
                      ? 'bg-warn h-3.5'
                      : phase === 'SPEAKING'
                        ? 'bg-gold h-4'
                        : 'bg-ivory h-3'
                  }`}
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
            <span className="text-xs font-medium text-ivory whitespace-nowrap shrink-0">
              {label}
            </span>
            <span className="text-xs text-silver-dim truncate">{status}</span>
          </button>

          <button
            type="button"
            onClick={onStop}
            aria-label={phase === 'SPEAKING' ? 'Stop talking' : 'Stop task'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-high text-ivory hover:bg-danger/20 hover:text-danger transition-colors cursor-pointer"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>
        </div>

        {expanded && (
          <div className="mt-3 border-t border-stroke/70 pt-3">
            {steps.length > 0 && (
              <ol className="space-y-1.5 text-xs text-silver-dim max-h-32 overflow-y-auto mb-3 font-mono tabular-nums">
                {steps.slice(-4).map((s, idx) => (
                  <li key={idx} className="truncate">
                    {idx + 1}. {s}
                  </li>
                ))}
              </ol>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onOpenHome();
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stroke text-ivory hover:bg-surface-high transition-colors cursor-pointer whitespace-nowrap"
              >
                Open SIMON
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Collapse island"
                className="p-1.5 rounded-lg text-silver-dim hover:text-ivory hover:bg-surface-high transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  ChevronRight,
  Clock,
  History,
  Mic,
  Power,
  Send,
  Square,
  Zap,
  Volume2,
  X,
} from 'lucide-react';
import { ArcReactor } from './ArcReactor';
import { GUIDE_CONTENT, DEFAULT_WAKE_PHRASE } from '../lib/router';
import {
  AppTab,
  AssistantPhase,
  GuideState,
  Routine,
  SimonSettings,
  TaskRecord,
} from '../lib/types';

interface HomeViewProps {
  settings: SimonSettings;
  phase: AssistantPhase;
  statusText: string;
  lastResult: string | null;
  activeGuide: GuideState | null;
  activeTimer: { label: string; remainingSec: number } | null;
  activeVolume: number;
  routines: Routine[];
  tasks: TaskRecord[];
  onTogglePower: () => void;
  onTalk: () => void;
  onAbort: () => void;
  onSubmitCommand: (cmd: string) => void;
  onRunRoutine: (routine: Routine) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenHistory: () => void;
  onDismissGuide: () => void;
  onDismissCrash: () => void;
  onShareCrash: () => void;
  onCancelTimer: () => void;
}

const EXAMPLE_COMMANDS = [
  'Open YouTube',
  'Set a timer for 5 minutes',
  'Remember that I prefer short answers',
  'Show me how to use dark mode',
  'Offline mode',
  'What time is it',
];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HomeView({
  settings,
  phase,
  statusText,
  lastResult,
  activeGuide,
  activeTimer,
  activeVolume,
  routines,
  tasks,
  onTogglePower,
  onTalk,
  onAbort,
  onSubmitCommand,
  onRunRoutine,
  onNavigate,
  onOpenHistory,
  onDismissGuide,
  onDismissCrash,
  onShareCrash,
  onCancelTimer,
}: HomeViewProps) {
  const [command, setCommand] = useState('');
  const wakePhrase = settings.customWakePhrase || DEFAULT_WAKE_PHRASE;

  const configuredProviders = new Set(settings.profiles.map((p) => p.providerId));
  const modelStatusText =
    configuredProviders.has('openai') && configuredProviders.has('lmstudio')
      ? 'OpenAI + SIMON Local'
      : configuredProviders.has('openai')
        ? 'OpenAI configured'
        : configuredProviders.has('lmstudio')
          ? 'SIMON Local configured'
          : 'Add a model';

  const missingSetup: string[] = [];
  if (configuredProviders.size === 0) missingSetup.push('an AI model');
  if (!settings.downloads.voice) missingSetup.push('voice profile');

  const phaseLabel =
    phase === 'OFF'
      ? 'Off'
      : phase === 'IDLE'
        ? 'Ready'
        : phase === 'LISTENING'
          ? 'Listening'
          : phase === 'SPEAKING'
            ? 'Speaking'
            : 'Working';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = command.trim();
    if (!trimmed) return;
    onSubmitCommand(trimmed);
    setCommand('');
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* Crash banner */}
      {settings.crashPending && (
        <div className="rounded-xl border border-danger/70 bg-surface p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ivory">
              SIMON closed unexpectedly last time. Sharing the report helps get it fixed.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onDismissCrash}
                className="px-3 py-1.5 text-xs font-medium text-silver-dim hover:text-ivory transition-colors cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={onShareCrash}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-surface-high text-ivory hover:bg-stroke transition-colors cursor-pointer"
              >
                Share report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Setup banner */}
      {missingSetup.length > 0 && (
        <button
          type="button"
          onClick={() => onNavigate(configuredProviders.size === 0 ? 'models' : 'settings')}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-warn/60 bg-surface px-4 py-3.5 text-left hover:bg-surface-high/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Zap className="h-4 w-4 text-warn shrink-0" />
            <span className="text-sm text-ivory truncate">
              SIMON still needs: {missingSetup.join(', ')}. Select to finish setup.
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-silver-dim shrink-0" />
        </button>
      )}

      {/* Main 2-column balanced workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left: Primary Orb & Command Console */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-stroke bg-surface p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs text-silver-dim">
              Mode: {settings.aiMode === 'AUTO' ? 'Auto' : settings.aiMode === 'ONLINE' ? 'Online' : 'Offline'} ·{' '}
              Language: {settings.speechLanguage === 'hi' ? 'Hindi / Hinglish' : 'English'}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="inline-flex items-center gap-1 text-xs font-medium text-silver-dim hover:text-gold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{modelStatusText}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="my-8 flex flex-col items-center text-center">
            <ArcReactor
              phase={phase}
              size={196}
              onClick={phase === 'OFF' ? onTogglePower : phase === 'WORKING' ? onAbort : onTalk}
            />

            <h1 className="mt-6 text-2xl font-semibold tracking-tight text-ivory">
              {phaseLabel}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-silver-dim">
              {statusText}
            </p>

            {lastResult && phase !== 'WORKING' && (
              <p className="mt-3 max-w-md text-xs leading-relaxed text-silver border-t border-stroke/60 pt-3">
                Last task: {lastResult}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onTogglePower}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-colors cursor-pointer ${
                  phase === 'OFF'
                    ? 'bg-gold text-gold-on hover:bg-gold/90'
                    : 'border border-stroke bg-surface-high text-ivory hover:bg-stroke/70'
                }`}
              >
                <Power className="h-4 w-4" />
                {phase === 'OFF' ? 'Turn on' : 'Turn off'}
              </button>

              {(phase === 'WORKING' || phase === 'LISTENING' || phase === 'SPEAKING') && (
                <button
                  type="button"
                  onClick={onAbort}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-warn/70 px-5 py-3 text-sm font-medium text-warn hover:bg-warn/10 transition-colors cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Abort current task
                </button>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 rounded-xl border border-stroke bg-obsidian pl-4 pr-1.5 py-1.5 focus-within:border-gold transition-colors"
            >
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="Type a command…"
                className="flex-1 bg-transparent py-2 text-sm text-ivory placeholder:text-silver-dim/70 focus:outline-none min-w-0"
              />
              <button
                type="button"
                onClick={onTalk}
                aria-label="Talk"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  phase === 'LISTENING'
                    ? 'bg-gold/20 text-gold'
                    : 'text-silver-dim hover:bg-surface-high hover:text-ivory'
                }`}
              >
                <Mic className="h-4 w-4" />
              </button>
              <button
                type="submit"
                aria-label="Run command"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold text-gold-on hover:bg-gold/90 transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <p className="text-center text-xs text-silver-dim">
              Try “{wakePhrase}, text Mum I’m on my way”
            </p>
          </div>
        </section>

        {/* Right: Quick Routines, Active Device State, History & Try-it commands */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          {/* Active Guide Card (offline "Show me how") */}
          {activeGuide && (
            <div className="rounded-2xl border border-gold/60 bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-sm font-semibold text-ivory">
                  {activeGuide.topic ? GUIDE_CONTENT[activeGuide.topic].title : 'Show me how'}
                </h2>
                <button
                  type="button"
                  onClick={onDismissGuide}
                  aria-label="End guide"
                  className="text-silver-dim hover:text-ivory cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {activeGuide.topic ? (
                <ol className="mt-3 space-y-2 text-xs leading-relaxed text-silver list-decimal list-inside">
                  {GUIDE_CONTENT[activeGuide.topic].steps.map((s, idx) => (
                    <li key={idx}>
                      {activeGuide.appName && idx === 0
                        ? s.replace('the app you want to change', activeGuide.appName)
                        : s}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-silver-dim">
                  Try “show me how to change text size”, “use dark mode”, or “change notifications for Clock”.
                </p>
              )}
            </div>
          )}

          {/* Active timer / volume readout */}
          {(activeTimer || activeVolume !== 60) && (
            <div className="rounded-2xl border border-stroke bg-surface p-5">
              <div className="flex items-center justify-between gap-4">
                {activeTimer ? (
                  <div className="flex items-center gap-3 min-w-0">
                    <Clock className="h-4 w-4 text-gold shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs text-silver-dim truncate">{activeTimer.label}</div>
                      <div className="font-mono text-lg font-medium tabular-nums text-ivory">
                        {formatTimer(activeTimer.remainingSec)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 text-sm text-ivory">
                    <Volume2 className="h-4 w-4 text-silver-dim" />
                    <span className="font-mono tabular-nums">Media volume {activeVolume}%</span>
                  </div>
                )}
                {activeTimer && (
                  <button
                    type="button"
                    onClick={onCancelTimer}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stroke text-silver-dim hover:text-ivory hover:bg-surface-high cursor-pointer"
                  >
                    Stop timer
                  </button>
                )}
              </div>
              {activeTimer && (
                <div className="mt-3 pt-3 border-t border-stroke/60 flex items-center justify-between text-xs text-silver-dim">
                  <span>Media volume</span>
                  <span className="font-mono tabular-nums text-ivory">{activeVolume}%</span>
                </div>
              )}
            </div>
          )}

          {/* Routines card */}
          <div className="rounded-2xl border border-stroke bg-surface p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-ivory">Routines</h2>
              <button
                type="button"
                onClick={() => onNavigate('routines')}
                className="text-xs font-medium text-gold hover:underline cursor-pointer"
              >
                Manage routines
              </button>
            </div>
            <div className="divide-y divide-stroke/70">
              {routines.slice(0, 3).map((routine) => (
                <div key={routine.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ivory">{routine.name}</div>
                    <div className="text-xs text-silver-dim tabular-nums">
                      {routine.steps.length} {routine.steps.length === 1 ? 'step' : 'steps'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRunRoutine(routine)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stroke text-ivory hover:border-gold/70 hover:text-gold transition-colors cursor-pointer shrink-0"
                  >
                    Run
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Task history summary card */}
          <div className="rounded-2xl border border-stroke bg-surface p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-ivory">Task history</h2>
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:underline cursor-pointer"
              >
                <History className="h-3.5 w-3.5" />
                View all ({tasks.length})
              </button>
            </div>
            {tasks.length === 0 ? (
              <p className="text-xs leading-relaxed text-silver-dim">
                Recent commands and routines appear here with step-by-step replay.
              </p>
            ) : (
              <div className="divide-y divide-stroke/70">
                {tasks.slice(0, 3).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={onOpenHistory}
                    className="flex w-full items-center justify-between gap-3 py-2 first:pt-0 last:pb-0 text-left hover:text-gold transition-colors cursor-pointer"
                  >
                    <span className="truncate text-xs text-ivory">{t.title}</span>
                    <span className="text-xs text-silver-dim shrink-0">{t.state}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Instant command prompts */}
          <div className="rounded-2xl border border-stroke bg-surface p-5">
            <h2 className="text-sm font-semibold text-ivory mb-3">Quick commands</h2>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_COMMANDS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => onSubmitCommand(ex)}
                  className="rounded-lg border border-stroke bg-obsidian px-2.5 py-1.5 text-xs text-silver hover:border-gold/70 hover:text-ivory transition-colors cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

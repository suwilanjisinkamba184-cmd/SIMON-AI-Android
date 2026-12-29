import { useCallback, useEffect, useRef, useState } from 'react';
import { Cpu, Home, ListChecks, MessageSquareText, Settings as SettingsIcon } from 'lucide-react';
import { FloatingBubble } from './components/FloatingBubble';
import { HomeView } from './components/HomeView';
import { ModelsView } from './components/ModelsView';
import { OnboardingModal } from './components/OnboardingModal';
import { RoutinesView } from './components/RoutinesView';
import { SettingsView } from './components/SettingsView';
import { SharePlanView } from './components/SharePlanView';
import { TaskHistoryModal } from './components/TaskHistoryModal';
import { TaskIsland } from './components/TaskIsland';
import { buildMemoryPromptBlock, callOpenAiChat, routeModels } from './lib/ai';
import {
  DEFAULT_WAKE_PHRASE,
  SENSITIVE_REFUSAL,
  isSensitiveText,
  parseFastCommand,
  parseMemoryIntent,
} from './lib/router';
import {
  DEFAULT_SETTINGS,
  STUDY_ROUTINE,
  loadAliases,
  loadMemories,
  loadPhrases,
  loadRoutines,
  loadSettings,
  loadSpeakers,
  loadTasks,
  routineKey,
  saveAliases,
  saveMemories,
  savePhrases,
  saveRoutines,
  saveSettings,
  saveSpeakers,
  saveTasks,
} from './lib/store';
import {
  AppAlias,
  AppTab,
  AssistantPhase,
  GuideState,
  MemoryFact,
  PhraseCorrection,
  Routine,
  SimonSettings,
  TaskRecord,
  TaskState,
  VoiceIdentityProfile,
} from './lib/types';
import { speakText, startListeningOnce, stopListening, stopSpeaking } from './lib/voice';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'models', label: 'Brain', icon: Cpu },
  { id: 'routines', label: 'Routines', icon: ListChecks },
  { id: 'share', label: 'Share', icon: MessageSquareText },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export function App() {
  const [settings, setSettings] = useState<SimonSettings>(() => loadSettings());
  const [routines, setRoutines] = useState<Routine[]>(() => loadRoutines());
  const [memories, setMemories] = useState<MemoryFact[]>(() => loadMemories());
  const [aliases, setAliases] = useState<AppAlias[]>(() => loadAliases());
  const [phrases, setPhrases] = useState<PhraseCorrection[]>(() => loadPhrases());
  const [tasks, setTasks] = useState<TaskRecord[]>(() => loadTasks());
  const [speakers, setSpeakers] = useState<VoiceIdentityProfile[]>(() => loadSpeakers());

  const [tab, setTab] = useState<AppTab>('home');
  const [phase, setPhase] = useState<AssistantPhase>(() =>
    loadSettings().switchedOn ? 'IDLE' : 'OFF',
  );
  const [statusText, setStatusText] = useState<string>(() => {
    const s = loadSettings();
    return s.switchedOn
      ? `Say “${s.customWakePhrase || DEFAULT_WAKE_PHRASE}” or type a command`
      : 'Turn SIMON on to start listening';
  });
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [liveSteps, setLiveSteps] = useState<string[]>([]);
  const [activeGuide, setActiveGuide] = useState<GuideState | null>(null);
  const [activeVolume, setActiveVolume] = useState<number>(60);
  const [activeTimer, setActiveTimer] = useState<{ label: string; remainingSec: number } | null>(
    null,
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const abortRef = useRef(false);

  // Persist slices cleanly
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveRoutines(routines), [routines]);
  useEffect(() => saveMemories(memories), [memories]);
  useEffect(() => saveAliases(aliases), [aliases]);
  useEffect(() => savePhrases(phrases), [phrases]);
  useEffect(() => saveTasks(tasks), [tasks]);
  useEffect(() => saveSpeakers(speakers), [speakers]);

  // Countdown timer effect
  useEffect(() => {
    if (!activeTimer) return;
    const id = window.setInterval(() => {
      setActiveTimer((prev) => {
        if (!prev) return null;
        if (prev.remainingSec <= 1) {
          const msg = `${prev.label} finished.`;
          setLastResult(msg);
          setStatusText(msg);
          speakText(msg, {
            speed: settings.voiceSpeed,
            kokoroSpeaker: settings.kokoroSpeaker,
          });
          return null;
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer, settings.voiceSpeed, settings.kokoroSpeaker]);

  const updateSettings = useCallback((patch: Partial<SimonSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const recordTask = useCallback(
    (title: string, state: TaskState, steps: string[]) => {
      if (!settings.rememberTasks) return;
      const entry: TaskRecord = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        title,
        state,
        createdAt: Date.now(),
        steps,
      };
      setTasks((prev) => [entry, ...prev].slice(0, 100));
    },
    [settings.rememberTasks],
  );

  const finishWithMessage = useCallback(
    (msg: string, speak = true) => {
      setLastResult(msg);
      setStatusText(msg);
      if (speak) {
        setPhase('SPEAKING');
        speakText(msg, {
          speed: settings.voiceSpeed,
          kokoroSpeaker: settings.kokoroSpeaker,
          onDone: () => setPhase(settings.switchedOn ? 'IDLE' : 'OFF'),
        });
      } else {
        setPhase(settings.switchedOn ? 'IDLE' : 'OFF');
      }
    },
    [settings.voiceSpeed, settings.kokoroSpeaker, settings.switchedOn],
  );

  const handleTogglePower = () => {
    const next = !settings.switchedOn;
    updateSettings({ switchedOn: next });
    if (next) {
      setPhase('IDLE');
      setStatusText(`Say “${settings.customWakePhrase || DEFAULT_WAKE_PHRASE}” or type a command`);
    } else {
      stopListening();
      stopSpeaking();
      setPhase('OFF');
      setStatusText('Turn SIMON on to start listening');
    }
  };

  const handleAbort = () => {
    abortRef.current = true;
    stopListening();
    stopSpeaking();
    setPhase(settings.switchedOn ? 'IDLE' : 'OFF');
    setStatusText('Task stopped.');
    setLiveSteps([]);
  };

  const handleRunRoutine = useCallback(
    (routine: Routine) => {
      if (!settings.switchedOn) {
        updateSettings({ switchedOn: true });
      }
      abortRef.current = false;
      setTab('home');
      setPhase('WORKING');
      const stepsLog: string[] = [];
      setLiveSteps([]);

      routine.steps.forEach((step, idx) => {
        if (abortRef.current) return;
        const progress =
          step.type === 'volume'
            ? `Step ${idx + 1} of ${routine.steps.length}: Set media volume to ${step.percent}%`
            : step.type === 'timer'
              ? `Step ${idx + 1} of ${routine.steps.length}: Started a ${step.minutes}-minute timer`
              : `Step ${idx + 1} of ${routine.steps.length}: Opened ${step.label}`;
        stepsLog.push(progress);
        if (step.type === 'volume') setActiveVolume(step.percent);
        if (step.type === 'timer') {
          setActiveTimer({ label: `${routine.name} timer`, remainingSec: step.minutes * 60 });
        }
      });

      setLiveSteps(stepsLog);
      const summary = `Finished ${routine.name}.`;
      recordTask(`Routine: ${routine.name}`, 'Completed', stepsLog);
      finishWithMessage(summary, true);
    },
    [settings.switchedOn, updateSettings, recordTask, finishWithMessage],
  );

  const handleSubmitCommand = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      if (!settings.switchedOn) {
        updateSettings({ switchedOn: true });
      }

      abortRef.current = false;
      setPhase('WORKING');
      setStatusText(trimmed);
      const steps: string[] = [`Heard: "${trimmed}"`];
      setLiveSteps(steps);

      // Apply user phrase corrections first
      let effective = trimmed;
      for (const p of phrases) {
        const re = new RegExp(`\\b${p.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
        effective = effective.replace(re, p.meaning);
      }

      // 1. Check if the command matches a saved routine by name
      const rKey = routineKey(effective.replace(/^run routine\s+/i, ''));
      const matchedRoutine = routines.find((r) => routineKey(r.name) === rKey);
      if (matchedRoutine) {
        handleRunRoutine(matchedRoutine);
        return;
      }

      // 2. Check Memory intents ("remember that...", "when I say yt open YouTube", "forget...", "what do you remember")
      const memIntent = parseMemoryIntent(effective);
      if (memIntent) {
        if (memIntent.type === 'remember') {
          if (isSensitiveText(memIntent.text)) {
            steps.push('Rejected sensitive content (SensitiveFilter)');
            recordTask(trimmed, 'Failed', steps);
            finishWithMessage(SENSITIVE_REFUSAL);
            return;
          }
          const fact: MemoryFact = {
            id: Date.now(),
            text: memIntent.text,
            style: memIntent.style,
            createdAt: Date.now(),
          };
          setMemories((prev) => [fact, ...prev]);
          steps.push(`Saved ${memIntent.style ? 'response preference' : 'note'}: "${memIntent.text}"`);
          recordTask(trimmed, 'Completed', steps);
          finishWithMessage(`Saved to memory: ${memIntent.text}.`);
          return;
        }
        if (memIntent.type === 'teach_app') {
          const alias: AppAlias = {
            id: Date.now(),
            phrase: memIntent.phrase,
            target: memIntent.target,
            createdAt: Date.now(),
          };
          setAliases((prev) => [alias, ...prev]);
          steps.push(`Saved alias: "${memIntent.phrase}" -> ${memIntent.target}`);
          recordTask(trimmed, 'Completed', steps);
          finishWithMessage(`Got it. When you say "${memIntent.phrase}", I'll map it to ${memIntent.target}.`);
          return;
        }
        if (memIntent.type === 'teach_phrase') {
          const entry: PhraseCorrection = {
            id: Date.now(),
            phrase: memIntent.phrase,
            meaning: memIntent.meaning,
            createdAt: Date.now(),
          };
          setPhrases((prev) => [entry, ...prev]);
          steps.push(`Saved phrase correction: "${memIntent.phrase}" -> "${memIntent.meaning}"`);
          recordTask(trimmed, 'Completed', steps);
          finishWithMessage(`Got it. When you say "${memIntent.phrase}", I'll understand "${memIntent.meaning}".`);
          return;
        }
        if (memIntent.type === 'forget') {
          const needle = memIntent.what.toLowerCase();
          const before = memories.length;
          setMemories((prev) => prev.filter((m) => !m.text.toLowerCase().includes(needle)));
          const removed = before - memories.filter((m) => !m.text.toLowerCase().includes(needle)).length;
          const msg = removed > 0 ? `Forgot ${removed} matching note${removed === 1 ? '' : 's'}.` : `No saved note matched "${memIntent.what}".`;
          steps.push(msg);
          recordTask(trimmed, 'Completed', steps);
          finishWithMessage(msg);
          return;
        }
        if (memIntent.type === 'list_all') {
          const msg =
            memories.length === 0
              ? 'Nothing is saved in memory yet.'
              : `I remember ${memories.length} note${memories.length === 1 ? '' : 's'}: ${memories.slice(0, 3).map((m) => m.text).join('; ')}.`;
          steps.push('Listed saved memories');
          recordTask(trimmed, 'Completed', steps);
          finishWithMessage(msg);
          return;
        }
      }

      // 3. Fast offline command router (English, Hinglish, Devanagari)
      const fast = parseFastCommand(effective);
      if (fast) {
        let reply = '';
        if (fast.type === 'set_mode') {
          updateSettings({ aiMode: fast.mode });
          reply = `Switched to ${fast.mode.toLowerCase()} mode.`;
        } else if (fast.type === 'set_language') {
          updateSettings({ speechLanguage: fast.lang });
          reply = fast.lang === 'hi' ? 'Switched voice language to Hindi and Hinglish.' : 'Switched voice language to English.';
        } else if (fast.type === 'ask') {
          if (fast.kind === 'TIME') {
            reply = `It is ${new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}.`;
          } else if (fast.kind === 'DATE') {
            reply = `Today is ${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}.`;
          } else {
            reply = 'Battery telemetry is available on the Android companion app.';
          }
        } else if (fast.type === 'volume') {
          let next = activeVolume;
          if (fast.change === 'SET' && fast.percent !== undefined) next = fast.percent;
          else if (fast.change === 'UP') next = Math.min(100, activeVolume + 15);
          else if (fast.change === 'DOWN') next = Math.max(0, activeVolume - 15);
          else if (fast.change === 'MUTE') next = 0;
          else if (fast.change === 'UNMUTE') next = 60;
          setActiveVolume(next);
          reply = fast.change === 'MUTE' ? 'Muted media volume.' : `Media volume set to ${next}%.`;
        } else if (fast.type === 'set_timer') {
          setActiveTimer({ label: 'SIMON timer', remainingSec: fast.seconds });
          const mins = Math.floor(fast.seconds / 60);
          reply = mins > 0 ? `Timer set for ${mins} min.` : `Timer set for ${fast.seconds} seconds.`;
        } else if (fast.type === 'set_alarm') {
          reply = `Alarm noted for ${String(fast.hour).padStart(2, '0')}:${String(fast.minute).padStart(2, '0')}. System alarm creation requires Android.`;
        } else if (fast.type === 'guide') {
          setActiveGuide({ topic: fast.topic, appName: fast.appName });
          reply = fast.topic ? 'Opened the offline guide on the right.' : 'Try asking how to use dark mode, change text size, or manage notifications.';
        } else if (fast.type === 'open_app') {
          const aliasMatch = aliases.find((a) => a.phrase.toLowerCase() === fast.query.toLowerCase());
          const target = aliasMatch ? aliasMatch.target : fast.query;
          reply = `Routed instant command: open ${target}. App launching runs on Android.`;
        } else if (fast.type === 'web_search') {
          const q = encodeURIComponent(fast.query);
          const url = fast.site === 'youtube' ? `https://www.youtube.com/results?search_query=${q}` : `https://www.google.com/search?q=${q}`;
          reply = `Prepared ${fast.site} search for "${fast.query}" (${url}).`;
        } else if (fast.type === 'play_youtube') {
          reply = `Prepared YouTube playback request for "${fast.query}".`;
        } else if (fast.type === 'flashlight') {
          reply = fast.on === false ? 'Flashlight off command routed.' : 'Flashlight toggle routed (requires Android camera flash).';
        } else if (fast.type === 'runtime_control') {
          reply =
            fast.action === 'STATUS'
              ? 'Local command router is active in this browser. Full Qwen2.5 GGUF runtime requires the Android app.'
              : 'On-device GGUF download is managed in the Android companion app.';
        } else {
          reply = `Recognized instant command: ${fast.type.replace(/_/g, ' ')}.`;
        }

        steps.push(`FastCommandRouter -> ${fast.type}`);
        steps.push(reply);
        setLiveSteps(steps);
        recordTask(trimmed, 'Completed', steps);
        finishWithMessage(reply, true);
        return;
      }

      // 4. Route to OpenAI if configured and allowed by AiMode
      const routed = routeModels(settings);
      const cloud = routed.ordered.find((p) => p.providerId === 'openai' && p.apiKey.trim());

      if (cloud && settings.aiMode !== 'OFFLINE') {
        steps.push(`Routing to ${cloud.name} (${cloud.model})`);
        setLiveSteps([...steps]);
        const memBlock = settings.shareMemoryWithCloud
          ? buildMemoryPromptBlock(
              memories,
              settings.personalNotes,
              tasks.slice(0, 5).map((t) => t.title),
            )
          : '';
        const systemPrompt = [
          'You are SIMON, a concise, calm personal voice assistant.',
          'Answer clearly in 1-3 sentences unless asked for detail.',
          memBlock,
        ]
          .filter(Boolean)
          .join('\n\n');
        const res = await callOpenAiChat({
          profile: cloud,
          systemPrompt,
          userText: effective,
        });
        if (abortRef.current) return;
        steps.push(res.ok ? `Reply received from ${cloud.name}` : res.text);
        recordTask(trimmed, res.ok ? 'Completed' : 'Failed', steps);
        finishWithMessage(res.text, res.ok);
        return;
      }

      // No online model configured
      const msg =
        settings.aiMode === 'OFFLINE'
          ? 'Offline mode is active. Try an instant command (e.g. "open YouTube", "set a timer for 5 minutes", "show me how to use dark mode"), or switch to Online/Auto with OpenAI configured.'
          : 'No OpenAI key configured yet. Open Brain to connect OpenAI for open-ended questions, or use instant commands and routines locally.';
      steps.push('No cloud model available for open-ended query');
      recordTask(trimmed, 'Completed', steps);
      finishWithMessage(msg, false);
    },
    [
      settings,
      phrases,
      routines,
      memories,
      aliases,
      tasks,
      activeVolume,
      updateSettings,
      handleRunRoutine,
      recordTask,
      finishWithMessage,
    ],
  );

  const handleTalk = () => {
    if (phase === 'LISTENING') {
      stopListening();
      setPhase(settings.switchedOn ? 'IDLE' : 'OFF');
      return;
    }
    if (!settings.switchedOn) updateSettings({ switchedOn: true });
    setTab('home');
    setPhase('LISTENING');
    setStatusText('Listening…');
    startListeningOnce({
      lang: settings.speechLanguage,
      onInterim: (t) => setStatusText(t),
      onResult: (t) => {
        void handleSubmitCommand(t);
      },
      onError: (msg) => {
        setLastResult(msg);
        setStatusText(msg);
      },
      onEnd: () => {
        setPhase((prev) => (prev === 'LISTENING' ? (settings.switchedOn ? 'IDLE' : 'OFF') : prev));
      },
    });
  };

  const handleSaveRoutine = (routine: Routine) => {
    setRoutines((prev) => {
      const idx = prev.findIndex((r) => r.id === routine.id);
      if (idx < 0) return [...prev, routine];
      const next = [...prev];
      next[idx] = routine;
      return next;
    });
  };

  const handleClearAllData = () => {
    localStorage.clear();
    setSettings(DEFAULT_SETTINGS);
    setRoutines([STUDY_ROUTINE]);
    setMemories([]);
    setAliases([]);
    setPhrases([]);
    setTasks([]);
    setSpeakers([]);
    setPhase('OFF');
    setStatusText('Turn SIMON on to start listening');
    setLastResult(null);
  };

  return (
    <div className="min-h-screen bg-obsidian text-ivory flex flex-col">
      {/* Dynamic Island Overlay */}
      <TaskIsland
        visible={settings.showIsland}
        phase={phase}
        status={statusText}
        steps={liveSteps}
        onStop={handleAbort}
        onOpenHome={() => setTab('home')}
      />

      {/* Top Navigation Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 border-b border-stroke/80 bg-obsidian/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-ivory whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-gold/60 bg-surface">
              <span className="h-2.5 w-2.5 rounded-full bg-gold" />
            </span>
            SIMON AI
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'text-gold border-b border-gold'
                    : 'text-silver-dim hover:text-ivory border-b border-transparent'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleTogglePower}
            className={`rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              phase === 'OFF'
                ? 'bg-gold text-gold-on hover:bg-gold/90'
                : 'border border-stroke bg-surface-high text-ivory hover:border-gold'
            }`}
          >
            {phase === 'OFF' ? 'Turn on' : 'Turn off'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {tab === 'home' && (
          <HomeView
            settings={settings}
            phase={phase}
            statusText={statusText}
            lastResult={lastResult}
            activeGuide={activeGuide}
            activeTimer={activeTimer}
            activeVolume={activeVolume}
            routines={routines}
            tasks={tasks}
            onTogglePower={handleTogglePower}
            onTalk={handleTalk}
            onAbort={handleAbort}
            onSubmitCommand={(cmd) => void handleSubmitCommand(cmd)}
            onRunRoutine={handleRunRoutine}
            onNavigate={setTab}
            onOpenHistory={() => setHistoryOpen(true)}
            onDismissGuide={() => setActiveGuide(null)}
            onDismissCrash={() => updateSettings({ crashPending: null })}
            onShareCrash={() => updateSettings({ crashPending: null })}
            onCancelTimer={() => setActiveTimer(null)}
          />
        )}

        {tab === 'models' && (
          <ModelsView settings={settings} onUpdateSettings={updateSettings} />
        )}

        {tab === 'routines' && (
          <RoutinesView
            routines={routines}
            onSaveRoutine={handleSaveRoutine}
            onDeleteRoutine={(id) => setRoutines((prev) => prev.filter((r) => r.id !== id))}
            onRunRoutine={handleRunRoutine}
          />
        )}

        {tab === 'share' && <SharePlanView settings={settings} />}

        {tab === 'settings' && (
          <SettingsView
            settings={settings}
            memories={memories}
            aliases={aliases}
            phrases={phrases}
            speakers={speakers}
            onUpdateSettings={updateSettings}
            onAddMemory={(text, style) =>
              setMemories((prev) => [{ id: Date.now(), text, style, createdAt: Date.now() }, ...prev])
            }
            onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
            onDeleteAlias={(id) => setAliases((prev) => prev.filter((a) => a.id !== id))}
            onDeletePhrase={(id) => setPhrases((prev) => prev.filter((p) => p.id !== id))}
            onClearAllMemory={() => {
              setMemories([]);
              setAliases([]);
              setPhrases([]);
            }}
            onAddSpeaker={(name, role) =>
              setSpeakers((prev) => [
                ...prev,
                {
                  id: `spk-${Date.now()}`,
                  name,
                  role,
                  enrolledAt: Date.now(),
                  samplePhrase: settings.customWakePhrase || DEFAULT_WAKE_PHRASE,
                },
              ])
            }
            onDeleteSpeaker={(id) => setSpeakers((prev) => prev.filter((s) => s.id !== id))}
            onClearAllData={handleClearAllData}
            onOpenOnboarding={() => setOnboardingOpen(true)}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex md:hidden items-center justify-around border-t border-stroke bg-surface/95 backdrop-blur-md py-2 px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-gold' : 'text-silver-dim'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating Bubble (desktop edge) */}
      <FloatingBubble
        visible={settings.showBubble}
        phase={phase}
        initialLeft={settings.bubbleOnLeft}
        initialY={settings.bubbleY}
        onTap={handleTalk}
        onPositionChange={(left, y) => updateSettings({ bubbleOnLeft: left, bubbleY: y })}
      />

      {/* Task History Replay Modal */}
      <TaskHistoryModal
        open={historyOpen}
        tasks={tasks}
        onClose={() => setHistoryOpen(false)}
        onDeleteTask={(id) => setTasks((prev) => prev.filter((t) => t.id !== id))}
        onClearAll={() => setTasks([])}
      />

      {/* Onboarding Walkthrough Modal */}
      <OnboardingModal
        open={onboardingOpen}
        settings={settings}
        onUpdateSettings={updateSettings}
        onGoToModels={() => setTab('models')}
        onClose={() => setOnboardingOpen(false)}
      />
    </div>
  );
}

export default App;

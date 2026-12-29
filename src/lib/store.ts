import {
  AppAlias,
  MemoryFact,
  PhraseCorrection,
  Routine,
  SimonSettings,
  TaskRecord,
  VoiceIdentityProfile,
} from './types';

const KEYS = {
  settings: 'simon.settings.v1',
  routines: 'simon.routines.v1',
  memories: 'simon.memories.v1',
  aliases: 'simon.aliases.v1',
  phrases: 'simon.phrases.v1',
  tasks: 'simon.tasks.v1',
  speakers: 'simon.speakers.v1',
} as const;

export const DEFAULT_SETTINGS: SimonSettings = {
  maxSteps: 40,
  allowScreenshots: true,
  customWakePhrase: '',
  wakeWordEnabled: true,
  switchedOn: false,
  startOnBoot: false,
  personalNotes: '',
  appTips: '',
  showIsland: true,
  showBubble: true,
  bubbleOnLeft: false,
  bubbleY: 0.4,
  onboarded: true,
  fallbackEnabled: true,
  voiceEngine: 'kokoro',
  kokoroSpeaker: 9,
  voiceSpeed: 1.0,
  interruptByTalking: true,
  followUp: true,
  aiMode: 'AUTO',
  speechLanguage: 'en',
  confirmSensitive: true,
  shareMemoryWithCloud: false,
  localServerAutoStart: true,
  rememberTasks: true,
  embeddedRuntimeEnabled: true,
  downloadModelOnMobile: false,
  primaryId: null,
  profiles: [],
  cloudVoices: {
    openai: { id: 'openai', apiKey: '', model: 'gpt-4o-mini-tts', voice: 'onyx', baseUrl: 'https://api.openai.com/v1' },
    elevenlabs: { id: 'elevenlabs', apiKey: '', model: 'eleven_flash_v2_5', voice: 'JBFqnCBsd6RMkjVDRZzb', baseUrl: 'https://api.elevenlabs.io/v1' },
    fish: { id: 'fish', apiKey: '', model: 's2.1-pro', voice: '', baseUrl: 'https://api.fish.audio/v1' },
    custom: { id: 'custom', apiKey: '', model: 'tts-1', voice: 'alloy', baseUrl: 'https://192.168.1.10:8880/v1' },
  },
  callAssistant: {
    autoAnswerEnabled: false,
    autoAnswerDelaySeconds: 8,
    answerOnlyWhenScreenLocked: true,
  },
  downloads: {
    wakeWord: false,
    speech: false,
    voice: false,
    localModel: false,
  },
  crashPending: null,
};

export const STUDY_ROUTINE: Routine = {
  id: 'study',
  name: 'Study time',
  steps: [
    { type: 'volume', percent: 20 },
    { type: 'timer', minutes: 25 },
  ],
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadSettings(): SimonSettings {
  const saved = readJson<Partial<SimonSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    cloudVoices: {
      ...DEFAULT_SETTINGS.cloudVoices,
      ...(saved.cloudVoices ?? {}),
    },
    callAssistant: {
      ...DEFAULT_SETTINGS.callAssistant,
      ...(saved.callAssistant ?? {}),
    },
    downloads: {
      ...DEFAULT_SETTINGS.downloads,
      ...(saved.downloads ?? {}),
    },
  };
}

export function saveSettings(s: SimonSettings): void {
  writeJson(KEYS.settings, s);
}

export function loadRoutines(): Routine[] {
  const saved = readJson<Routine[] | null>(KEYS.routines, null);
  return saved && saved.length > 0 ? saved : [STUDY_ROUTINE];
}

export function saveRoutines(items: Routine[]): void {
  writeJson(KEYS.routines, items);
}

export function loadMemories(): MemoryFact[] {
  return readJson<MemoryFact[]>(KEYS.memories, []);
}

export function saveMemories(items: MemoryFact[]): void {
  writeJson(KEYS.memories, items);
}

export function loadAliases(): AppAlias[] {
  return readJson<AppAlias[]>(KEYS.aliases, []);
}

export function saveAliases(items: AppAlias[]): void {
  writeJson(KEYS.aliases, items);
}

export function loadPhrases(): PhraseCorrection[] {
  return readJson<PhraseCorrection[]>(KEYS.phrases, []);
}

export function savePhrases(items: PhraseCorrection[]): void {
  writeJson(KEYS.phrases, items);
}

export function loadTasks(): TaskRecord[] {
  return readJson<TaskRecord[]>(KEYS.tasks, []);
}

export function saveTasks(items: TaskRecord[]): void {
  writeJson(KEYS.tasks, items.slice(0, 100));
}

export function loadSpeakers(): VoiceIdentityProfile[] {
  return readJson<VoiceIdentityProfile[]>(KEYS.speakers, []);
}

export function saveSpeakers(items: VoiceIdentityProfile[]): void {
  writeJson(KEYS.speakers, items);
}

export function getLocalStorageBreakdown(): { key: string; bytes: number; label: string }[] {
  const labelMap: Record<string, string> = {
    [KEYS.settings]: 'Settings & model profiles',
    [KEYS.routines]: 'Personal routines',
    [KEYS.memories]: 'Saved memories',
    [KEYS.aliases]: 'App name aliases',
    [KEYS.phrases]: 'Phrase corrections',
    [KEYS.tasks]: 'Task history & replay steps',
    [KEYS.speakers]: 'Voice identity enrollments',
  };
  return Object.entries(labelMap).map(([key, label]) => {
    const val = localStorage.getItem(key) ?? '';
    return { key, label, bytes: new Blob([val]).size };
  });
}

export function routineKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

export type AiMode = 'AUTO' | 'ONLINE' | 'OFFLINE';

export type AssistantPhase = 'OFF' | 'IDLE' | 'LISTENING' | 'WORKING' | 'SPEAKING';

export type ProviderId = 'openai' | 'lmstudio';

export interface ProviderPreset {
  id: ProviderId;
  label: string;
  roleLabel: string;
  defaultBaseUrl: string;
  defaultModel: string;
  needsKey: boolean;
  helpText: string;
}

export const PROVIDERS: ProviderPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    roleLabel: 'Online primary',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    needsKey: true,
    helpText: 'Get an API key at platform.openai.com -> API keys. Use any model that supports tool calling.',
  },
  {
    id: 'lmstudio',
    label: 'SIMON Local (on this device)',
    roleLabel: 'On this device',
    defaultBaseUrl: 'http://127.0.0.1/v1',
    defaultModel: 'qwen2.5-1.5b-instruct',
    needsKey: false,
    helpText: 'SIMON Local represents the bundled on-device Qwen2.5 1.5B Instruct runtime. Instant commands, routines, memories, and message planning run locally in this browser with no API key.',
  },
];

export interface ModelProfile {
  id: string;
  name: string;
  providerId: ProviderId;
  baseUrl: string;
  apiKey: string;
  model: string;
  effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
}

export interface KokoroVoice {
  sid: number;
  name: string;
  accent: string;
  shortAccent: 'UK' | 'US';
}

export const KOKORO_VOICES: KokoroVoice[] = [
  { sid: 9, name: 'George', accent: 'British male', shortAccent: 'UK' },
  { sid: 10, name: 'Lewis', accent: 'British male', shortAccent: 'UK' },
  { sid: 7, name: 'Emma', accent: 'British female', shortAccent: 'UK' },
  { sid: 8, name: 'Isabella', accent: 'British female', shortAccent: 'UK' },
  { sid: 5, name: 'Adam', accent: 'American male', shortAccent: 'US' },
  { sid: 6, name: 'Michael', accent: 'American male', shortAccent: 'US' },
  { sid: 1, name: 'Bella', accent: 'American female', shortAccent: 'US' },
  { sid: 2, name: 'Nicole', accent: 'American female', shortAccent: 'US' },
  { sid: 3, name: 'Sarah', accent: 'American female', shortAccent: 'US' },
  { sid: 4, name: 'Sky', accent: 'American female', shortAccent: 'US' },
  { sid: 0, name: 'Default', accent: 'American female', shortAccent: 'US' },
];

export type VoiceEngineId = 'kokoro' | 'openai' | 'elevenlabs' | 'fish' | 'custom';

export interface CloudVoicePreset {
  id: Exclude<VoiceEngineId, 'kokoro'>;
  name: string;
  defaultModel: string;
  defaultVoice: string;
  defaultBaseUrl: string;
  keyHint: string;
  voiceHint: string;
  needsKey: boolean;
  editableUrl: boolean;
}

export const CLOUD_VOICES: CloudVoicePreset[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o-mini-tts',
    defaultVoice: 'onyx',
    defaultBaseUrl: 'https://api.openai.com/v1',
    keyHint: 'Get a key at platform.openai.com -> API keys. If you have added an OpenAI model, its key is reused automatically.',
    voiceHint: 'alloy, ash, ballad, coral, echo, fable, onyx, nova, sage, shimmer, or verse',
    needsKey: true,
    editableUrl: false,
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    defaultModel: 'eleven_flash_v2_5',
    defaultVoice: 'JBFqnCBsd6RMkjVDRZzb',
    defaultBaseUrl: 'https://api.elevenlabs.io/v1',
    keyHint: 'Get a key at elevenlabs.io -> Developers -> API keys.',
    voiceHint: 'A voice ID from your ElevenLabs voice library. The default is George, a warm British voice.',
    needsKey: true,
    editableUrl: false,
  },
  {
    id: 'fish',
    name: 'Fish Audio',
    defaultModel: 's2.1-pro',
    defaultVoice: '',
    defaultBaseUrl: 'https://api.fish.audio/v1',
    keyHint: 'Get a key at fish.audio -> API keys.',
    voiceHint: 'The ID of a voice on fish.audio. Leave empty for the default voice.',
    needsKey: true,
    editableUrl: false,
  },
  {
    id: 'custom',
    name: 'Custom',
    defaultModel: 'tts-1',
    defaultVoice: 'alloy',
    defaultBaseUrl: 'https://192.168.1.10:8880/v1',
    keyHint: 'An HTTPS server with an OpenAI-compatible /audio/speech endpoint. A key may be optional.',
    voiceHint: 'The voice name your server expects.',
    needsKey: false,
    editableUrl: true,
  },
];

export interface CloudVoiceConfig {
  id: Exclude<VoiceEngineId, 'kokoro'>;
  apiKey: string;
  model: string;
  voice: string;
  baseUrl: string;
}

export type RoutineStep =
  | { type: 'volume'; percent: number }
  | { type: 'timer'; minutes: number }
  | { type: 'app'; label: string; pkg: string };

export interface Routine {
  id: string;
  name: string;
  steps: RoutineStep[];
}

export const ROUTINE_APP_CHOICES: { label: string; pkg: string }[] = [
  { label: 'Notes', pkg: 'com.simon.notes' },
  { label: 'Clock', pkg: 'com.android.deskclock' },
  { label: 'YouTube', pkg: 'com.google.android.youtube' },
  { label: 'Spotify', pkg: 'com.spotify.music' },
  { label: 'WhatsApp', pkg: 'com.whatsapp' },
  { label: 'Gmail', pkg: 'com.google.android.gm' },
  { label: 'Chrome', pkg: 'com.android.chrome' },
  { label: 'Maps', pkg: 'com.google.android.apps.maps' },
  { label: 'Calendar', pkg: 'com.google.android.calendar' },
  { label: 'Calculator', pkg: 'com.google.android.calculator' },
];

export interface MemoryFact {
  id: number;
  text: string;
  style: boolean;
  createdAt: number;
}

export interface AppAlias {
  id: number;
  phrase: string;
  target: string;
  createdAt: number;
}

export interface PhraseCorrection {
  id: number;
  phrase: string;
  meaning: string;
  createdAt: number;
}

export type TaskState = 'Completed' | 'Failed' | 'Running' | 'Interrupted' | 'Cancelled';

export interface TaskRecord {
  id: number;
  title: string;
  state: TaskState;
  createdAt: number;
  steps: string[];
}

export interface CallAssistantSettings {
  autoAnswerEnabled: boolean;
  autoAnswerDelaySeconds: number;
  answerOnlyWhenScreenLocked: boolean;
}

export interface VoiceIdentityProfile {
  id: string;
  name: string;
  role: 'Owner' | 'Trusted Speaker';
  enrolledAt: number;
  samplePhrase: string;
}

export interface AssetDownloadState {
  wakeWord: boolean;
  speech: boolean;
  voice: boolean;
  localModel: boolean;
}

export interface SimonSettings {
  maxSteps: number;
  allowScreenshots: boolean;
  customWakePhrase: string;
  wakeWordEnabled: boolean;
  switchedOn: boolean;
  startOnBoot: boolean;
  personalNotes: string;
  appTips: string;
  showIsland: boolean;
  showBubble: boolean;
  bubbleOnLeft: boolean;
  bubbleY: number;
  onboarded: boolean;
  fallbackEnabled: boolean;
  voiceEngine: VoiceEngineId;
  kokoroSpeaker: number;
  voiceSpeed: number;
  interruptByTalking: boolean;
  followUp: boolean;
  aiMode: AiMode;
  speechLanguage: 'en' | 'hi';
  confirmSensitive: boolean;
  shareMemoryWithCloud: boolean;
  localServerAutoStart: boolean;
  rememberTasks: boolean;
  embeddedRuntimeEnabled: boolean;
  downloadModelOnMobile: boolean;
  primaryId: string | null;
  profiles: ModelProfile[];
  cloudVoices: Record<Exclude<VoiceEngineId, 'kokoro'>, CloudVoiceConfig>;
  callAssistant: CallAssistantSettings;
  downloads: AssetDownloadState;
  crashPending: string | null;
}

export type AppTab = 'home' | 'models' | 'routines' | 'share' | 'settings';

export type GuideTopicId = 'DARK_THEME' | 'FONT_SIZE' | 'NOTIFICATIONS';

export interface GuideState {
  topic: GuideTopicId | null;
  appName?: string;
}

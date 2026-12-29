import { KOKORO_VOICES } from './types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let activeRecognition: SpeechRecognitionLike | null = null;

export function startListeningOnce(options: {
  lang: 'en' | 'hi';
  onInterim?: (text: string) => void;
  onResult: (text: string) => void;
  onError: (msg: string) => void;
  onEnd: () => void;
}): () => void {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) {
    options.onError('Speech recognition is not supported in this browser. Type your command instead.');
    options.onEnd();
    return () => {};
  }
  stopListening();
  const rec = new Ctor();
  rec.lang = options.lang === 'hi' ? 'hi-IN' : 'en-US';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  activeRecognition = rec;

  let finalTranscript = '';

  rec.onresult = (ev) => {
    let interim = '';
    for (let i = 0; i < ev.results.length; i++) {
      const r = ev.results[i];
      const text = r[0]?.transcript ?? '';
      if (r.isFinal) {
        finalTranscript += text + ' ';
      } else {
        interim += text;
      }
    }
    if (interim && options.onInterim) options.onInterim(interim.trim());
    if (finalTranscript.trim()) options.onResult(finalTranscript.trim());
  };

  rec.onerror = (ev) => {
    const map: Record<string, string> = {
      'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser.',
      'no-speech': 'No speech detected. Tap the mic and try again.',
      network: 'Speech recognition needs a network connection in this browser.',
    };
    options.onError(map[ev.error] ?? `Microphone error: ${ev.error}`);
  };

  rec.onend = () => {
    if (activeRecognition === rec) activeRecognition = null;
    options.onEnd();
  };

  try {
    rec.start();
  } catch {
    options.onError('Could not start microphone listening.');
    options.onEnd();
  }

  return () => stopListening();
}

export function stopListening(): void {
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch {
      // Ignore already stopped
    }
    activeRecognition = null;
  }
}

export function speakText(
  text: string,
  options: { speed: number; kokoroSpeaker?: number; onDone?: () => void },
): boolean {
  if (!isSpeechSynthesisSupported()) {
    options.onDone?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = Math.max(0.7, Math.min(1.5, options.speed));
    const voiceMeta = KOKORO_VOICES.find((v) => v.sid === options.kokoroSpeaker);
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0 && voiceMeta) {
      const targetLang = voiceMeta.shortAccent === 'UK' ? 'en-GB' : 'en-US';
      const match = voices.find((v) => v.lang.startsWith(targetLang)) ?? voices.find((v) => v.lang.startsWith('en'));
      if (match) utter.voice = match;
    }
    utter.onend = () => options.onDone?.();
    utter.onerror = () => options.onDone?.();
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    options.onDone?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

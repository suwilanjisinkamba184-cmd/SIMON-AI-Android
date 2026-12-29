import { AiMode, GuideTopicId } from './types';

export const DEFAULT_WAKE_PHRASE = 'Wake up Simon';

const VALID_WAKE_RE = /^[A-Za-z]+(?: [A-Za-z]+)*$/;

export function normalizeWakePhrase(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function isValidWakePhrase(text: string): boolean {
  return text.length >= 1 && text.length <= 40 && VALID_WAKE_RE.test(text);
}

// --- Lexicon.kt port (English, Hinglish, and Devanagari normalization) ---
const DEVANAGARI_DIGITS = '०१२३४५६७८९';
const LEADING_PHRASES = ['can you', 'could you', 'would you', 'will you', 'can u'];
const LEADING_WORDS = new Set([
  'hey', 'hi', 'ok', 'okay', 'jarvis', 'simon', 'wake', 'up', 'please', 'plz', 'pls', 'kindly', 'zara', 'jara', 'mujhe',
]);
const TRAILING_WORDS = new Set(['please', 'plz', 'pls', 'na', 'yaar', 'jaldi', 'now', 'abhi']);

function devKey(s: string): string {
  return s.normalize('NFD').replace(/\u093C/g, '');
}

const RAW_WORDS: Record<string, string> = {
  'खोलो': 'kholo', 'खोल': 'kholo', 'खोलिए': 'kholo', 'खोलें': 'kholo', 'खोलना': 'kholo',
  'चालू': 'chalu', 'शुरू': 'shuru', 'बंद': 'band', 'बन्द': 'band',
  'करो': 'karo', 'करें': 'karo', 'कीजिए': 'karo', 'कीजिये': 'karo', 'कर': 'kar',
  'दो': 'do', 'दीजिए': 'do', 'दीजिये': 'do',
  'चलाओ': 'chalao', 'चला': 'chala', 'बजाओ': 'bajao', 'बजा': 'baja',
  'रोको': 'roko', 'रुको': 'roko', 'रोक': 'roko',
  'बढ़ाओ': 'badhao', 'बढाओ': 'badhao', 'बढ़ा': 'badha', 'घटाओ': 'ghatao', 'घटा': 'ghata', 'कम': 'kam',
  'जलाओ': 'jalao', 'जला': 'jala', 'बुझाओ': 'bujhao', 'बुझा': 'bujha',
  'लगाओ': 'lagao', 'लगा': 'laga', 'जाओ': 'jao', 'जा': 'ja', 'चलो': 'chalo',
  'दिखाओ': 'dikhao', 'दिखा': 'dikha', 'बताओ': 'batao', 'बता': 'bata',
  'ओपन': 'open', 'कॉल': 'call', 'डायल': 'dial', 'लॉन्च': 'launch', 'स्टार्ट': 'start', 'ऑन': 'on', 'ऑफ': 'off', 'बैक': 'back',
  'होम': 'home', 'पीछे': 'peeche', 'वापस': 'wapas', 'ऊपर': 'upar', 'उपर': 'upar', 'नीचे': 'neeche',
  'स्क्रॉल': 'scroll', 'स्क्रीनशॉट': 'screenshot', 'सर्च': 'search', 'खोजो': 'khojo', 'ढूंढो': 'dhundo',
  'को': 'ko', 'का': 'ka', 'में': 'mein', 'पर': 'par', 'पे': 'pe', 'क्या': 'kya', 'है': 'hai', 'हैं': 'hain',
  'कितने': 'kitne', 'कितनी': 'kitni', 'आज': 'aaj', 'बजे': 'baje',
  'आवाज़': 'awaaz', 'आवाज': 'awaaz', 'वॉल्यूम': 'volume', 'वोल्यूम': 'volume', 'म्यूट': 'mute', 'अनम्यूट': 'unmute',
  'टॉर्च': 'torch', 'टोर्च': 'torch', 'फ्लैशलाइट': 'flashlight',
  'म्यूजिक': 'music', 'म्यूज़िक': 'music', 'गाना': 'gaana', 'गाने': 'gaana', 'अगला': 'agla', 'पिछला': 'pichla',
  'टाइमर': 'timer', 'अलार्म': 'alarm', 'मिनट': 'minute', 'घंटा': 'ghanta', 'घंटे': 'ghante', 'सेकंड': 'second',
  'सुबह': 'subah', 'शाम': 'shaam', 'रात': 'raat', 'दोपहर': 'dopahar', 'टाइम': 'time', 'बैटरी': 'battery',
  'वाईफाई': 'wifi', 'वाईफ़ाई': 'wifi', 'वाई-फाई': 'wifi', 'ब्लूटूथ': 'bluetooth', 'जार्विस': 'jarvis', 'साइमन': 'simon',
  'यूट्यूब': 'youtube', 'व्हाट्सएप': 'whatsapp', 'व्हाट्सऐप': 'whatsapp', 'वाट्सएप': 'whatsapp', 'वॉट्सएप': 'whatsapp',
  'व्हाट्सअप': 'whatsapp', 'इंस्टाग्राम': 'instagram', 'फेसबुक': 'facebook', 'क्रोम': 'chrome', 'कैमरा': 'camera',
  'सेटिंग': 'settings', 'सेटिंग्स': 'settings', 'सेटिंगस': 'settings', 'गूगल': 'google', 'मैप': 'maps', 'मैप्स': 'maps',
  'जीमेल': 'gmail', 'टेलीग्राम': 'telegram', 'स्पॉटिफाई': 'spotify', 'कैलकुलेटर': 'calculator', 'गैलरी': 'gallery',
  'फोटो': 'photos', 'फोटोज': 'photos', 'फोन': 'phone', 'मैसेज': 'messages', 'मैसेजेस': 'messages', 'प्ले': 'play',
  'स्टोर': 'store', 'नेटफ्लिक्स': 'netflix', 'अमेज़न': 'amazon', 'अमेजन': 'amazon', 'पेटीएम': 'paytm', 'फोनपे': 'phonepe',
  'ट्विटर': 'twitter', 'स्नैपचैट': 'snapchat', 'घड़ी': 'clock', 'घडी': 'clock',
};

const WORD_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(RAW_WORDS).map(([k, v]) => [devKey(k), v]),
);

export function normalizeLexicon(raw: string): string {
  let t = devKey(raw.toLowerCase());
  let mapped = '';
  for (const ch of t) {
    const idx = DEVANAGARI_DIGITS.indexOf(ch);
    mapped += idx >= 0 ? String(idx) : ch;
  }
  t = mapped.replace(/\b([ap])\.\s?m\b\.?/g, '$1m');
  t = t.replace(/[^\p{L}\p{M}\p{N}:+\s]/gu, ' ');
  return t
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => WORD_MAP[w] ?? w)
    .join(' ');
}

export function cleanCommand(raw: string): string {
  const words = normalizeLexicon(raw).split(' ').filter(Boolean);
  let changed = true;
  while (changed && words.length > 0) {
    changed = false;
    const head2 = words.slice(0, 2).join(' ');
    if (head2 === 'wake up' && (words[2] === 'simon' || words[2] === 'jarvis')) {
      words.splice(0, 3);
      changed = true;
    } else if (LEADING_PHRASES.includes(head2)) {
      words.splice(0, 2);
      changed = true;
    } else if (words[0] !== 'wake' && words[0] !== 'up' && LEADING_WORDS.has(words[0])) {
      words.shift();
      changed = true;
    }
  }
  while (words.length > 0 && TRAILING_WORDS.has(words[words.length - 1])) {
    words.pop();
  }
  return words.join(' ');
}

// --- GuideTopic.kt port ---
export function parseGuideTopic(text: string): { topic: GuideTopicId | null; appName?: string } | null {
  const prefix = /^(show me how|walk me through|how do i|how can i)(?: |$)/.exec(text);
  if (!prefix) return null;
  let topic: GuideTopicId | null = null;
  if (text.includes('dark mode') || text.includes('dark theme')) {
    topic = 'DARK_THEME';
  } else if (/\b(?:text|font) (?:size|bigger|larger|smaller)|\b(?:bigger|larger|smaller) (?:text|font)/.test(text)) {
    topic = 'FONT_SIZE';
  } else if (text.includes('notification')) {
    topic = 'NOTIFICATIONS';
  } else if (prefix[1] === 'show me how' || prefix[1] === 'walk me through') {
    topic = null;
  } else {
    return null;
  }
  let appName: string | undefined;
  if (text.includes('this app')) {
    appName = 'this app';
  } else {
    const appAfter = /\bnotifications? (?:for|from|in|on) (.+)$/.exec(text);
    if (appAfter) {
      appName = appAfter[1].replace(/^the /, '').replace(/ app$/, '');
    }
  }
  return { topic, appName };
}

// --- SensitiveFilter.kt port ---
const SENSITIVE_WORDS = /\b(password|passcode|pass word|pin|otp|one time (?:password|code)|cvv|cvc|card number|credit card|debit card|aadhaar|aadhar|pan card|ssn|social security|bank account|account number|ifsc|upi pin|secret key|private key|api key|access token|login code|recovery code)\b/i;
const LONG_NUMBER = /(?:\d[ -]?){12,}/;

export const SENSITIVE_REFUSAL = "I won't store that, because it looks like a password or a private number.";

export function isSensitiveText(text: string): boolean {
  return SENSITIVE_WORDS.test(text) || LONG_NUMBER.test(text);
}

// --- MemoryIntentParser.kt port ---
export type MemoryIntent =
  | { type: 'teach_app'; phrase: string; target: string }
  | { type: 'teach_phrase'; phrase: string; meaning: string }
  | { type: 'remember'; text: string; style: boolean }
  | { type: 'forget'; what: string }
  | { type: 'list_all' };

const GREETING_RE = /^(?:(?:hey|ok|okay|wake up)\s+)?(?:jarvis|simon)[,.]?\s+/i;
const TEACH_WHEN = /^(?:when|if|whenever) i (?:say|said|tell you|ask for|call)\s+["“']?(.+?)["”']?,?\s+(?:then\s+|you should\s+|please\s+)?(?:open|launch|start|go to)\s+(?:the\s+)?["“']?(.+?)["”']?(?:\s+app|\s+application)?[.!]?$/i;
const TEACH_MEANS = /^["“']?(.+?)["”']?\s+(?:means|mean|refers to|is another name for|stands for)\s+(?:the\s+)?["“']?(.+?)["”']?\s+app[.!]?$/i;
const TEACH_HI = /^(?:jab main|jab maine|agar main|jab)\s+(.+?)\s+(?:bolun|bolu|bolta hoon|bolta hu|kahun|kahu|bole|bolo|kahoon)(?:\s+to|\s+tab)?\s+(?:to\s+)?(.+?)\s+(?:kholo|khol do|khol dena|khol de|open karo|chalao|chalana)[.!]?$/i;
const PHRASE_EN = /^(?:when|if|whenever) i (?:say|said) ["“']?(.+?)["”']?,?\s+(?:i|what i) mean(?:t)?\s+["“']?(.+?)["”']?[.!]?$/i;
const PHRASE_HI = /^(?:jab main|jab maine|jab)\s+(.+?)\s+(?:bolun|bolu|bolta hoon|bolta hu|kahun|kahu)(?:\s+to)?\s+mera matlab\s+(.+?)\s+(?:hota hai|hai|hota)[.!]?$/i;
const TEACH_HI_MATLAB = /^(.+?)\s+ka matlab\s+(.+?)\s+(?:app\s+)?hai[.!]?$/i;
const REMEMBER_RE = /^(?:please\s+)?(?:remember|note|keep in mind|don't forget|dont forget)(?:\s+that)?[,:]?\s+(.+)$/i;
const REMEMBER_HI_RE = /^(?:yaad rakho|yaad rakhna|yaad kar lo|yaad rakh lo)(?:\s+ki)?[,:]?\s+(.+)$/i;
const FORGET_RE = /^(?:please\s+)?(?:forget|delete|remove|erase)(?:\s+the)?(?:\s+(?:memory|memories|note))?(?:\s+(?:about|that|of))?\s+(.+)$/i;
const FORGET_HI_RE = /^(?:bhool jao|bhool ja|mita do|hata do)\s+(.+)$/i;
const LIST_RE = /^(?:what do you (?:remember|know about me)|what all do you remember|show (?:me )?(?:my |your )?memor(?:y|ies)|list (?:my )?memories|tum kya yaad rakhte ho|meri memory dikhao|kya kya yaad hai)[?.!]?$/i;
const STYLE_TOPIC = /\b(short|brief|concise|detailed|long answers?|hindi|hinglish|english|formal|casual|simple|one line)\b/i;
const STYLE_CUE = /\b(prefer|like|want|answers?|repl(?:y|ies)|respond|speak|talk|pasand|chahiye|bolo)\b/i;
const FORGET_VAGUE = new Set(['it', 'that', 'this', 'everything', 'all', 'anything']);
const EMPTY_FACTS = new Set(['that', 'this', 'it', 'me', 'ki', 'to']);

function cleanPhrase(s: string): string {
  return s.trim().replace(/^["'“”,.!]+|["'“”,.!]+$/g, '').trim().toLowerCase();
}

function parseTeach(s: string): MemoryIntent | null {
  const p = PHRASE_EN.exec(s) ?? PHRASE_HI.exec(s);
  if (p) {
    const phrase = cleanPhrase(p[1]);
    const meaning = cleanPhrase(p[2]);
    if (phrase && meaning && phrase.split(' ').length <= 4 && meaning.split(' ').length <= 6) {
      return { type: 'teach_phrase', phrase, meaning };
    }
  }
  const m = TEACH_WHEN.exec(s) ?? TEACH_MEANS.exec(s) ?? TEACH_HI.exec(s) ?? TEACH_HI_MATLAB.exec(s);
  if (!m) return null;
  const phrase = cleanPhrase(m[1]);
  const target = cleanPhrase(m[2]);
  if (!phrase || !target || phrase.split(' ').length > 4 || target.split(' ').length > 4) return null;
  return { type: 'teach_app', phrase, target };
}

export function parseMemoryIntent(raw: string): MemoryIntent | null {
  const s = raw.trim().replace(GREETING_RE, '').trim();
  if (!s) return null;
  const taught = parseTeach(s);
  if (taught) return taught;

  const forgetMatch = FORGET_RE.exec(s) ?? FORGET_HI_RE.exec(s);
  if (forgetMatch) {
    const w = forgetMatch[1].trim().replace(/[.! ]+$/, '');
    return w.length < 3 || FORGET_VAGUE.has(w.toLowerCase()) ? null : { type: 'forget', what: w };
  }

  if (LIST_RE.test(s)) return { type: 'list_all' };

  const remMatch = REMEMBER_RE.exec(s) ?? REMEMBER_HI_RE.exec(s);
  if (!remMatch) return null;
  const fact = remMatch[1].trim();
  const nestedTeach = parseTeach(fact);
  if (nestedTeach) return nestedTeach;
  const text = fact.replace(/\s+/g, ' ').replace(/[.! ]+$/, '');
  if (text.length < 3 || EMPTY_FACTS.has(text.toLowerCase())) return null;
  return {
    type: 'remember',
    text: text.slice(0, 200),
    style: STYLE_TOPIC.test(text) && STYLE_CUE.test(text),
  };
}

// --- FastCommandRouter.kt port ---
export type FastCommand =
  | { type: 'open_app'; query: string }
  | { type: 'press'; key: 'back' | 'home' | 'recents' | 'notifications' | 'quick_settings' }
  | { type: 'scroll'; direction: 'up' | 'down' | 'left' | 'right' }
  | { type: 'volume'; change: 'UP' | 'DOWN' | 'MUTE' | 'UNMUTE' | 'SET'; percent?: number }
  | { type: 'flashlight'; on: boolean | null }
  | { type: 'media'; action: 'PLAY' | 'PAUSE' | 'NEXT' | 'PREVIOUS' }
  | { type: 'web_search'; query: string; site: string }
  | { type: 'play_youtube'; query: string }
  | { type: 'guide'; topic: GuideTopicId | null; appName?: string }
  | { type: 'open_settings'; page: string; toggleRequested?: boolean }
  | { type: 'open_camera' }
  | { type: 'set_alarm'; hour: number; minute: number }
  | { type: 'set_timer'; seconds: number }
  | { type: 'dial'; number: string }
  | { type: 'call_contact'; name: string }
  | { type: 'tap_text'; text: string }
  | { type: 'type_text'; text: string }
  | { type: 'screenshot' }
  | { type: 'lock_screen' }
  | { type: 'ask'; kind: 'TIME' | 'DATE' | 'BATTERY' }
  | { type: 'set_mode'; mode: AiMode }
  | { type: 'set_language'; lang: 'en' | 'hi' }
  | { type: 'runtime_control'; action: 'DOWNLOAD' | 'STATUS' };

const MODE_RE = /^(?:go |switch to |switch |use |set |turn on )?(offline|online|auto|automatic)(?: mode)?(?: on| karo| kar do| kar de| chalu karo)?$/;
const LANG_VERBS = new Set(['speak', 'listen', 'talk', 'understand', 'reply', 'bolo', 'suno', 'samjho']);
const LANG_RE = /^(?:please )?(?:(?:speak|listen|talk|understand|reply|bolo|suno|samjho)(?: to me)?(?: in| me| mein)? )?(hindi|hinglish|english)(?: mode)?(?: me| mein| on| karo| kar do| suno| samjho| bolo)*$/;
const BACK_RE = /^(?:go |press |navigate |take me )?back(?: button| karo| kar do| jao| chalo| ja)?$|^(?:peeche|piche|wapas|vapas)(?: jao| ja| chalo| karo| kar do)?$/;
const HOME_RE = /^(?:go |press |take me |navigate |show )?(?:to )?(?:the )?home(?: screen| button| page)?(?: par| pe)?(?: jao| ja| chalo| karo| kar do| dikhao)?$/;
const RECENTS_RE = /^(?:open |show |go to )?(?:the )?(?:recent apps?|recents?|app switcher)(?: kholo| dikhao| karo)?$/;
const NOTIF_RE = /^(?:open |show |pull down |check )?(?:the )?(?:my )?notifications?(?: panel| shade| bar| drawer)?(?: kholo| dikhao| dikha do| karo)?$/;
const QUICK_RE = /^(?:open |show |pull down )?(?:the )?quick settings?(?: panel)?(?: kholo| dikhao)?$/;
const SCREENSHOT_RE = /^(?:take |capture |grab )?(?:a )?(?:screenshot|screen shot|screen capture)(?: lo| le| karo| kar do| lena)?$/;
const LOCK_RE = /^lock(?: the)?(?: phone| screen| device| mobile)?(?: karo| kar do)?$|^(?:phone|screen) lock(?: karo| kar do)?$/;
const SCROLL_OK = new Set(['scroll', 'swipe', 'down', 'up', 'left', 'right', 'neeche', 'niche', 'upar', 'oopar', 'karo', 'kar', 'do', 'the', 'page', 'screen', 'a', 'little', 'bit', 'thoda', 'aur', 'more', 'ko']);
const VOLUME_WORDS = new Set(['volume', 'awaaz', 'sound', 'aawaz', 'awaz']);
const UP_WORDS = new Set(['up', 'increase', 'raise', 'louder', 'higher', 'badhao', 'badha', 'zyada', 'jyada', 'full', 'max', 'maximum']);
const DOWN_WORDS = new Set(['down', 'decrease', 'lower', 'reduce', 'quieter', 'softer', 'kam', 'ghatao', 'ghata', 'low', 'min', 'minimum']);
const TORCH_WORDS = new Set(['flashlight', 'torch', 'flash', 'tourch', 'tarch', 'flashlite']);
const ON_WORDS = new Set(['on', 'enable', 'jalao', 'jala', 'chalu', 'start', 'shuru', 'laga', 'lagao', 'activate']);
const OFF_WORDS = new Set(['off', 'disable', 'band', 'bujhao', 'bujha', 'stop', 'shut', 'deactivate']);
const MUSIC_WORDS = new Set(['music', 'song', 'songs', 'gaana', 'gana', 'gaane', 'audio', 'track', 'tune']);
const MEDIA_FILLER = new Set(['the', 'some', 'my', 'karo', 'kar', 'do', 'de', 'ek', 'ko']);
const PLAY_WORDS = new Set(['play', 'resume', 'start', 'bajao', 'baja', 'chalao', 'chala', 'laga', 'lagao', 'shuru']);
const PAUSE_WORDS = new Set(['pause', 'stop', 'roko', 'ruko', 'band', 'rok']);
const NEXT_WORDS = new Set(['next', 'skip', 'agla', 'agle', 'aage']);
const PREV_WORDS = new Set(['previous', 'prev', 'pichla', 'pichle', 'pichhla', 'last']);
const TIME_RE = /^(?:what(?: s|s| is)? the time(?: now| right now)?|what time is it(?: now| right now)?|tell me the time|current time|time kya hai|time kya hua hai|time kitna hua hai|kitne baje hain?|time batao|time bata do)$/;
const DATE_RE = /^(?:what(?: s|s| is)? (?:the )?(?:date|day)(?: today| is it)?|what day is it(?: today)?|today s date|todays date|aaj (?:ki )?date(?: kya hai)?|aaj kya date hai|aaj kaun sa din hai|aaj konsa din hai|date kya hai|which day is it)$/;
const BATTERY_RE = /^(?:what(?: s|s| is)? (?:the )?battery(?: level| percentage| percent)?|how much battery(?: is left| do i have| left)?|battery (?:level|percentage|percent|status)|battery kitni (?:hai|hain|bachi hai)|battery kitna hai|battery kitne percent hai)$/;
const DURATION_RE = /(\d+)\s*(seconds?|secs?|minutes?|mins?|minat|hours?|hrs?|ghanta|ghante|ghantey)/g;
const CLOCK_RE = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje|bje)?(?=\s|$)/;
const DIAL_A = /^(?:call|dial|phone)\s+(\+?[\d\s]{6,18})(?: karo| kar do)?$/;
const DIAL_B = /^(\+?[\d\s]{6,18}) ko (?:call|phone|dial)(?: karo| kar do)?$/;
const CALL_A = /^(?:make a call to|place a call to|give a call to|call|phone|ring|dial) (.+)$/;
const CALL_B = /^(.+?) ko (?:call|phone|dial)(?: karo| kar do| lagao| laga do| kijiye| kar de)?$|^(.+?) ko (?:phone|call) (?:lagao|laga do|karo|kar do)$/;
const NOT_A_NAME = new Set(['me', 'him', 'her', 'them', 'us', 'back', 'again', 'it', 'someone', 'somebody', 'anyone', 'a', 'the', 'number', 'now', 'later']);
const RUNTIME_DOWNLOAD_RE = /^(?:download|install|get|set up|setup) (?:the )?(?:offline|local|on device|ondevice) (?:model|ai|brain)$/;
const RUNTIME_STATUS_RE = /^(?:is )?(?:the )?(?:offline|local|on device|ondevice) (?:model|ai|brain) (?:status|running|ready|working)$|^(?:offline|local|on device|ondevice) (?:model|ai|brain) status$/;
const CAMERA_RE = /^(?:open |launch |start )?(?:the )?camera(?: app)?(?: kholo| open karo| chalao| chalu karo)?$/;
const YT_A = /^(?:open |launch |start )?youtube(?: app)? (?:and |then |aur )?(?:play|watch|chalao|bajao) (.+)$/;
const YT_B = /^(?:play|watch) (.+?) (?:on|in|from) youtube$/;
const YT_C = /^youtube (?:par|pe|me|mein) (.+?) (?:chalao|bajao|play karo|laga do|chala do|baja do|lagao|dikhao)$/;
const SEARCH_PREFIX_SITE = /^(youtube|google) (?:par|pe|me|mein|on|in) (?:search )?(.+?)(?: search karo| search kar do| dhundo| dhoondo)?$/;
const SEARCH_A = /^(?:search|google|look up|dhundo|dhoondo|khojo)(?: for)? (.+)$/;
const SEARCH_B = /^(.+?) (?:search karo|search kar do|search kar|dhundo|dhoondo|khojo|google karo|google kar do)$/;
const SEARCH_SITE = /^(.+?) (?:on|in|par|pe|me|mein) (google|youtube)(?: search)?$/;
const OPEN_A = /^(?:open|launch|start|run|go to|switch to|kholo)(?: karo| up)?(?: the)? (.+?)(?: app| application| ko)?$/;
const OPEN_B = /^(.+?)(?: app| application)? (?:kholo|khol do|khol de|kholna|khol dena|chalao|chala do|chalu karo|chalu kar do|open karo|open kar do|launch karo|start karo|dikhao|dikha do)$/;
const ON_SCREEN = new Set(['first', 'second', 'third', 'fourth', 'fifth', 'last', 'next', 'previous', 'top', 'video', 'videos', 'result', 'results', 'link', 'links', 'song', 'post', 'message', 'chat', 'email', 'article', 'pehla', 'pehli']);
const OPEN_BLOCKED = new Set(['it', 'this', 'that', 'something', 'anything', 'a', 'an', 'one', 'up']);
const TYPE_RAW = /^\W*(?:(?:hey|ok|okay|wake up)\s+(?:jarvis|simon)\W*)?(?:please\s+)?type\s+(.+?)[\s.]*$/i;
const TAP_A = /^(?:tap|click|press|touch|select|dabao|dabana)(?: on)?(?: the)? (.{1,30}?)(?: button| option| icon| tab)?$/;
const TAP_B = /^(.{1,30}?) (?:dabao|dabana|dabaiye|click karo|tap karo|press karo)$/;
const TAP_GENERIC = new Set(['it', 'this', 'that', 'screen', 'anywhere', 'here', 'there', 'something']);
const PAGES: [string, string][] = [
  ['mobile data', 'data'], ['wi fi', 'wifi'], ['wifi', 'wifi'], ['bluetooth', 'bluetooth'],
  ['battery', 'battery'], ['display', 'display'], ['brightness', 'display'], ['sound', 'sound'],
  ['location', 'location'], ['gps', 'location'], ['airplane', 'airplane'], ['flight', 'airplane'],
  ['hotspot', 'hotspot'], ['data', 'data'], ['apps', 'apps'], ['storage', 'storage'],
  ['accessibility', 'accessibility'], ['developer', 'developer'], ['notification', 'notification'],
  ['date', 'date'], ['language', 'language'],
];
const TOGGLE_PAGES = new Set(['wifi', 'bluetooth', 'airplane', 'hotspot', 'data', 'location']);

export function parseFastCommand(raw: string): FastCommand | null {
  const t = cleanCommand(raw);
  if (!t) return null;

  const guide = parseGuideTopic(t);
  if (guide) return { type: 'guide', topic: guide.topic, appName: guide.appName };

  const words = t.split(' ');
  if (words.length > 12) return null;

  const modeM = MODE_RE.exec(t);
  if (modeM && (t.includes('mode') || t.startsWith('go ') || t.startsWith('switch') || t.startsWith('use ') || t.startsWith('set ') || t.includes('karo') || t.includes('kar do'))) {
    const val = modeM[1].startsWith('auto') ? 'AUTO' : modeM[1].toUpperCase();
    return { type: 'set_mode', mode: val as AiMode };
  }

  const langM = LANG_RE.exec(t);
  if (langM && words.length > 1 && (words.includes('mode') || LANG_VERBS.has(words[0]) || words.slice(1).some((w) => LANG_VERBS.has(w) || w === 'karo'))) {
    return { type: 'set_language', lang: langM[1] === 'english' ? 'en' : 'hi' };
  }

  if (RUNTIME_DOWNLOAD_RE.test(t)) return { type: 'runtime_control', action: 'DOWNLOAD' };
  if (RUNTIME_STATUS_RE.test(t)) return { type: 'runtime_control', action: 'STATUS' };

  if (BACK_RE.test(t)) return { type: 'press', key: 'back' };
  if (HOME_RE.test(t)) return { type: 'press', key: 'home' };
  if (RECENTS_RE.test(t)) return { type: 'press', key: 'recents' };
  if (NOTIF_RE.test(t)) return { type: 'press', key: 'notifications' };
  if (QUICK_RE.test(t)) return { type: 'press', key: 'quick_settings' };
  if (SCREENSHOT_RE.test(t)) return { type: 'screenshot' };
  if (LOCK_RE.test(t)) return { type: 'lock_screen' };

  if (words.length <= 6 && (words.includes('scroll') || words.includes('swipe')) && words.every((w) => SCROLL_OK.has(w))) {
    const direction = words.includes('up') || words.includes('upar') || words.includes('oopar')
      ? 'up'
      : words.includes('left')
        ? 'left'
        : words.includes('right')
          ? 'right'
          : 'down';
    return { type: 'scroll', direction };
  }

  if (['mute', 'mute karo', 'mute kar do', 'silent', 'silent karo', 'silent kar do', 'mute phone', 'mute the phone'].includes(t)) {
    return { type: 'volume', change: 'MUTE' };
  }
  if (['unmute', 'unmute karo', 'unmute kar do'].includes(t)) return { type: 'volume', change: 'UNMUTE' };
  if (t === 'louder') return { type: 'volume', change: 'UP' };
  if (t === 'quieter') return { type: 'volume', change: 'DOWN' };
  if (words.some((w) => VOLUME_WORDS.has(w))) {
    const num = /\b(\d{1,3})\b/.exec(t);
    if (num) return { type: 'volume', change: 'SET', percent: Math.max(0, Math.min(100, Number(num[1]))) };
    if (words.some((w) => UP_WORDS.has(w))) return { type: 'volume', change: 'UP' };
    if (words.some((w) => DOWN_WORDS.has(w))) return { type: 'volume', change: 'DOWN' };
  }

  if (words.length <= 6 && words.some((w) => TORCH_WORDS.has(w))) {
    const on = words.some((w) => ON_WORDS.has(w));
    const off = words.some((w) => OFF_WORDS.has(w));
    if (on && !off) return { type: 'flashlight', on: true };
    if (off && !on) return { type: 'flashlight', on: false };
    if (!on && !off) return { type: 'flashlight', on: null };
  }

  if (words.length <= 5) {
    const hasMusic = words.some((w) => MUSIC_WORDS.has(w));
    const rest = words.filter((w) => !MUSIC_WORDS.has(w) && !MEDIA_FILLER.has(w));
    if (rest.length > 0) {
      if (rest.every((w) => NEXT_WORDS.has(w)) && (hasMusic || words.length <= 2)) return { type: 'media', action: 'NEXT' };
      if (rest.every((w) => PREV_WORDS.has(w)) && (hasMusic || words.length <= 2)) return { type: 'media', action: 'PREVIOUS' };
      if (hasMusic && rest.every((w) => PAUSE_WORDS.has(w))) return { type: 'media', action: 'PAUSE' };
      if (hasMusic && rest.every((w) => PLAY_WORDS.has(w))) return { type: 'media', action: 'PLAY' };
    }
  }

  if (TIME_RE.test(t)) return { type: 'ask', kind: 'TIME' };
  if (DATE_RE.test(t)) return { type: 'ask', kind: 'DATE' };
  if (BATTERY_RE.test(t)) return { type: 'ask', kind: 'BATTERY' };

  const isTimer = words.includes('timer');
  const isAlarm = words.includes('alarm') || (words.includes('wake') && words.includes('me')) || words.some((w) => w.startsWith('jaga'));
  if (isTimer || isAlarm) {
    let total = 0;
    DURATION_RE.lastIndex = 0;
    let dm: RegExpExecArray | null;
    while ((dm = DURATION_RE.exec(t)) !== null) {
      const n = Number(dm[1]);
      const unit = dm[2];
      total += n * (unit.startsWith('sec') ? 1 : unit.startsWith('min') ? 60 : 3600);
    }
    if (total > 0) return { type: 'set_timer', seconds: Math.min(total, 86400) };
    if (!isTimer) {
      const cm = CLOCK_RE.exec(t);
      if (cm) {
        let hour = Number(cm[1]);
        const minute = Number(cm[2] ?? '0');
        const explicit = cm[3] ?? '';
        if (minute >= 0 && minute <= 59 && hour >= 0 && hour <= 23) {
          const pm = explicit === 'pm' || (explicit !== 'am' && words.some((w) => ['shaam', 'evening', 'dopahar', 'afternoon', 'sham', 'raat', 'night'].includes(w)));
          if (hour <= 12) {
            if (pm && hour < 12) hour += 12;
            if (!pm && hour === 12) hour = 0;
          }
          return { type: 'set_alarm', hour, minute };
        }
      }
    }
  }

  const dialM = DIAL_A.exec(t) ?? DIAL_B.exec(t);
  if (dialM) {
    const number = dialM[1].replace(/[^\d+]/g, '');
    if (number.replace(/\D/g, '').length >= 6) return { type: 'dial', number };
  }

  const callM = CALL_A.exec(t) ?? CALL_B.exec(t);
  if (callM) {
    const name = (callM[1] || callM[2] || '').trim();
    const nw = name.split(' ');
    if (name && nw.length <= 3 && !NOT_A_NAME.has(nw[0]) && !/\d/.test(name)) {
      return { type: 'call_contact', name };
    }
  }

  if (words.length <= 6) {
    const hit = PAGES.find(([k]) => ` ${t} `.includes(` ${k} `) || ` ${t} `.includes(` ${k}s `));
    if (hit) {
      if (words.includes('settings') || words.includes('setting')) return { type: 'open_settings', page: hit[1] };
      if (TOGGLE_PAGES.has(hit[1]) && words.some((w) => ON_WORDS.has(w) || OFF_WORDS.has(w))) {
        return { type: 'open_settings', page: hit[1], toggleRequested: true };
      }
    }
  }

  if (CAMERA_RE.test(t)) return { type: 'open_camera' };

  const ytM = YT_A.exec(t) ?? YT_B.exec(t) ?? YT_C.exec(t);
  if (ytM && ytM[1]?.trim()) return { type: 'play_youtube', query: ytM[1].trim() };

  const openM = OPEN_A.exec(t) ?? OPEN_B.exec(t);
  if (openM) {
    const target = openM[1].trim();
    const tw = target.split(' ');
    if (target && tw.length <= 4 && !OPEN_BLOCKED.has(target) && !tw.some((w) => /^\d+$/.test(w)) && !tw.some((w) => ON_SCREEN.has(w)) && !target.includes(' and ') && !target.includes(' aur ')) {
      return { type: 'open_app', query: target };
    }
  }

  const sp = SEARCH_PREFIX_SITE.exec(t);
  if (sp) return { type: 'web_search', site: sp[1], query: sp[2].trim() };
  const sM = SEARCH_A.exec(t) ?? SEARCH_B.exec(t);
  if (sM) {
    const q = sM[1].trim();
    const ss = SEARCH_SITE.exec(q);
    if (ss) return { type: 'web_search', query: ss[1].trim(), site: ss[2] };
    return { type: 'web_search', query: q, site: 'google' };
  }

  const typeM = TYPE_RAW.exec(raw.trim());
  if (typeM) return { type: 'type_text', text: typeM[1].trim().slice(0, 300) };

  const tapM = TAP_A.exec(t) ?? TAP_B.exec(t);
  if (tapM) {
    const label = tapM[1].trim();
    if (label && !TAP_GENERIC.has(label)) return { type: 'tap_text', text: label };
  }

  return null;
}

// --- Built-in AppTips.kt port ---
export const BUILT_IN_APP_TIPS: { app: string; tips: string[] }[] = [
  {
    app: 'WhatsApp',
    tips: [
      'To find a chat, tap the search icon or search bar at the top of the Chats tab and type the name.',
      'The message box is usually labelled "Message". The Send button only appears after typing; when empty that spot is the voice note button.',
    ],
  },
  {
    app: 'YouTube',
    tips: [
      'Search with the magnifying glass button at the top, type the query and press enter.',
      'An ad may play before a video; a "Skip" button usually appears after a few seconds.',
    ],
  },
  {
    app: 'Chrome',
    tips: ['The address bar at the top accepts both web addresses and searches; type, then press enter.'],
  },
  {
    app: 'Gmail',
    tips: ['Start a new email with the "Compose" button at the bottom right. Fill in To, Subject and body, then tap Send.'],
  },
  {
    app: 'Maps',
    tips: ['Use the "Search here" box at the top. After choosing a place, "Directions" starts a route.'],
  },
  {
    app: 'Settings',
    tips: ['Use the search field at the top ("Search settings") instead of scrolling through menus.'],
  },
  {
    app: 'Telegram',
    tips: ['To find a chat, tap the search icon at the top right of the chat list and type the name.'],
  },
  {
    app: 'Spotify',
    tips: ['Open the Search tab at the bottom, then tap the search field at the top and type.'],
  },
];

// --- Guide instructions from guides.xml ---
export const GUIDE_CONTENT: Record<GuideTopicId, { title: string; steps: string[] }> = {
  DARK_THEME: {
    title: 'Use dark mode',
    steps: [
      'Open Settings on your device and go to Display.',
      'Scroll to Dark theme or Dark mode in Display.',
      'Tap the highlighted Dark theme control to change its setting.',
    ],
  },
  FONT_SIZE: {
    title: 'Change text size',
    steps: [
      'Open Settings on your device and go to Display.',
      'Look for Font size or Display size and text. Scroll if necessary.',
      'Drag the highlighted Font size slider until the preview is comfortable to read.',
    ],
  },
  NOTIFICATIONS: {
    title: 'Change notifications',
    steps: [
      'Open Settings -> Apps and choose the app you want to change.',
      'Tap Notifications.',
      'Look for the main switch to allow or silence notifications for this app.',
    ],
  },
};

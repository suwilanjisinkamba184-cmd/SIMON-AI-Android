export interface MessagePlan {
  title: string;
  location: string;
  packing: string;
  date: string; // YYYY-MM-DD or ''
  dateConfirmed: boolean;
  time: string; // HH:MM (24h) or ''
  timeHint: string;
}

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

const DATE_RE = new RegExp(
  `\\b(?:\\d{4}-\\d{2}-\\d{2}|(?:next |this )?(?:${DAY_NAMES.join('|')})|today|tomorrow|(?:${MONTHS.join('|')})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?)\\b`,
  'gi',
);
const CLOCK_RE = /\b(?:(?:at\s+)?(?:noon|midnight)|(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?|(?:at\s+)(\d{1,2})(?::(\d{2}))?|(?:([01]?\d|2[0-3]):([0-5]\d)))\b/gi;
const TZ_RE = /\b(?:UTC|GMT|[ECMP][DS]T|IST|BST|SAST|CET|CEST|AEST|PST|Z)\b|\d{1,2}:\d{2}[+-]\d{2}/i;
const PACKING_RE = /\b(?:remember to bring|don't forget to bring|bring|pack)\s+(.+?)(?=[.!?\n]|$)/gi;
const PLACE_RE = /(?:\bat\s+|(?<!\S)@\s*)([^,;.!?\n]+)/i;
const NAMED_DATE_RE = /^(\w+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/i;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseDate(raw: string, today: Date): { date: string; confirmed: boolean } {
  const lower = raw.toLowerCase();
  if (lower === 'today') return { date: toIsoDate(today), confirmed: true };
  if (lower === 'tomorrow') {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return { date: toIsoDate(d), confirmed: true };
  }
  const lastWord = lower.split(' ').pop() ?? '';
  const dayIdx = DAY_NAMES.indexOf(lastWord);
  if (dayIdx >= 0) {
    const d = new Date(today);
    const diff = (dayIdx - d.getDay() + 7) % 7;
    const add = lower.startsWith('next ') ? (diff === 0 ? 7 : diff + (diff <= 7 ? 0 : 0)) : diff;
    d.setDate(d.getDate() + (lower.startsWith('next ') && diff === 0 ? 7 : add));
    return { date: toIsoDate(d), confirmed: false };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(lower)) {
    return { date: lower, confirmed: true };
  }
  const named = NAMED_DATE_RE.exec(lower);
  if (named) {
    const monthIdx = MONTHS.indexOf(named[1].toLowerCase());
    if (monthIdx >= 0) {
      const dayNum = Number(named[2]);
      const yearNum = named[3] ? Number(named[3]) : today.getFullYear();
      const d = new Date(yearNum, monthIdx, dayNum);
      if (d.getMonth() === monthIdx) {
        if (!named[3] && d < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
          d.setFullYear(d.getFullYear() + 1);
        }
        return { date: toIsoDate(d), confirmed: Boolean(named[3]) };
      }
    }
  }
  return { date: '', confirmed: false };
}

function parseTime(match: RegExpExecArray): string {
  const full = match[0].toLowerCase();
  if (full.endsWith('noon')) return '12:00';
  if (full.endsWith('midnight')) return '00:00';
  const twelveHour = Boolean(match[3]);
  const hourStr = match[1] || match[4] || match[6] || '0';
  const minStr = match[2] || match[5] || match[7] || '00';
  let hour = Number(hourStr);
  const minute = Number(minStr);
  if (minute > 59 || hour > 23) return '';
  if (twelveHour) {
    if (hour < 1 || hour > 12) return '';
    hour = (hour % 12) + (match[3].toLowerCase() === 'p' ? 12 : 0);
    return `${pad(hour)}:${pad(minute)}`;
  }
  // A leading zero or hour > 12 identifies 24-hour time; bare "7" needs AM/PM.
  const rawHour = match[4] || match[6] || '';
  if (hour >= 1 && hour <= 12 && !rawHour.startsWith('0')) return '';
  return `${pad(hour)}:${pad(minute)}`;
}

export function extractMessagePlan(message: string, today = new Date()): MessagePlan {
  const packingMatches: string[] = [];
  PACKING_RE.lastIndex = 0;
  let pm: RegExpExecArray | null;
  while ((pm = PACKING_RE.exec(message)) !== null) {
    packingMatches.push(pm[1].trim());
  }

  PACKING_RE.lastIndex = 0;
  const body = message.replace(PACKING_RE, ' ').replace(/^[ ,.;?!]+|[ ,.;?!]+$/g, '');

  DATE_RE.lastIndex = 0;
  const dates = Array.from(body.matchAll(DATE_RE));
  CLOCK_RE.lastIndex = 0;
  const times: RegExpExecArray[] = [];
  let cm: RegExpExecArray | null;
  while ((cm = CLOCK_RE.exec(body)) !== null) times.push(cm);

  const dateResult = dates.length === 1 ? parseDate(dates[0][0], today) : { date: '', confirmed: false };
  const tzMatch = TZ_RE.exec(body);
  const singleTime = times.length === 1 && !tzMatch ? parseTime(times[0]) : '';
  const timeHint = singleTime
    ? ''
    : [...times.map((m) => m[0]), ...(tzMatch ? [tzMatch[0]] : [])].join(' / ').slice(0, 80);

  DATE_RE.lastIndex = 0;
  CLOCK_RE.lastIndex = 0;
  const withoutSchedule = body
    .replace(DATE_RE, ' ')
    .replace(CLOCK_RE, ' ')
    .replace(/\b(?:on|at)\s*(?=[,;.!?]|$)/gi, ' ');

  const place = PLACE_RE.exec(withoutSchedule);
  const titleBase = place
    ? withoutSchedule.slice(0, place.index) + withoutSchedule.slice(place.index + place[0].length)
    : withoutSchedule;
  const title = titleBase
    .replace(/\s+/g, ' ')
    .replace(/^[ ,;.?!-]+|[ ,;.?!-]+$/g, '')
    .replace(/ on$/i, '')
    .trim()
    .slice(0, 160);

  return {
    title,
    location: place ? place[1].trim() : '',
    packing: packingMatches.join('; '),
    date: dateResult.date,
    dateConfirmed: dateResult.confirmed,
    time: singleTime,
    timeHint,
  };
}

/** Generate an RFC 5545 .ics file string for either the main event or a 30-min-prior packing reminder. */
export function buildIcsEvent(plan: MessagePlan, asPackingReminder = false): string | null {
  if (!plan.date || !plan.time) return null;
  const [y, m, d] = plan.date.split('-').map(Number);
  const [hh, mm] = plan.time.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  if (asPackingReminder) {
    start.setMinutes(start.getMinutes() - 30);
  }
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + (asPackingReminder ? 15 : 60));

  const fmt = (dt: Date) =>
    `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;

  const summary = asPackingReminder
    ? `Bring ${plan.packing || 'items'}`
    : plan.title || 'Event';
  const desc = asPackingReminder
    ? `Packing reminder for ${plan.title || 'event'}`
    : plan.packing
      ? `Bring: ${plan.packing}`
      : '';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SIMON AI//Web Workspace//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}-${asPackingReminder ? 'pack' : 'evt'}@simonai.local`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${summary.replace(/[\r\n]/g, ' ')}`,
    ...(plan.location && !asPackingReminder ? [`LOCATION:${plan.location.replace(/[\r\n]/g, ' ')}`] : []),
    ...(desc ? [`DESCRIPTION:${desc.replace(/[\r\n]/g, ' ')}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

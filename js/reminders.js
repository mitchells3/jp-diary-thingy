// reminders.js — $0 reminders: .ics calendar file, best-effort local notification, app badge.
// buildICS / shouldNotify are pure and node-testable; the rest touch browser APIs defensively.
import { pad2, localDateStr } from './util.js';

const CRLF = '\r\n';

function icsEscape(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Fold a content line to <= 75 octets (RFC 5545 §3.1), never splitting a UTF-8 char. */
export function foldLine(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts = [];
  let cur = '', curLen = 0, limit = 75;
  for (const ch of line) {
    const l = enc.encode(ch).length;
    if (curLen + l > limit) {
      parts.push(cur);
      cur = ''; curLen = 0; limit = 74; // continuation lines start with a space
    }
    cur += ch; curLen += l;
  }
  parts.push(cur);
  return parts.join(CRLF + ' ');
}

function utcStamp(d) {
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T` +
    `${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`;
}

/** One VEVENT (lines) for a daily reminder at `time`. */
function veventLines({ time, ymd, now, url, title, durationMin, desc, alarm, slot = '' }) {
  const [hh, mm] = String(time).split(':').map((x) => parseInt(x, 10) || 0);
  const startMin = hh * 60 + mm;
  const endMin = Math.min(startMin + durationMin, 23 * 60 + 59);
  return [
    'BEGIN:VEVENT',
    `UID:hanashi-nikki-daily-${slot ? `${slot}-` : ''}${ymd}-${pad2(hh)}${pad2(mm)}@hanashi-nikki`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${ymd}T${pad2(hh)}${pad2(mm)}00`,
    `DTEND:${ymd}T${pad2(Math.floor(endMin / 60))}${pad2(endMin % 60)}00`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${icsEscape(title)}`,
    `DESCRIPTION:${icsEscape(desc)}`,
    ...(url ? [`URL:${icsEscape(url)}`] : []),
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(alarm)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ];
}

/** Valid 'HH:MM' (24 h)? */
export function isTime(t) { return /^([01]?\d|2[0-3]):[0-5]\d$/.test(String(t || '').trim()); }

/**
 * v8: the day's reminder slots, earliest first: [{ slot:'morning'|'evening', time }]. A blank / invalid morning time
 * means "evening only" (the old single reminder); the same time twice collapses to one.
 */
export function reminderSlots({ reminderTime = '20:00', reminderMorning = '' } = {}) {
  const out = [];
  if (isTime(reminderMorning)) out.push({ slot: 'morning', time: String(reminderMorning).trim() });
  out.push({ slot: 'evening', time: isTime(reminderTime) ? String(reminderTime).trim() : '20:00' });
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  out.sort((a, b) => toMin(a.time) - toMin(b.time));
  return out.filter((s, i) => i === 0 || s.time !== out[i - 1].time);
}

/**
 * buildICS({ time:'20:00', times?:['07:30','20:00'], startDate:'YYYY-MM-DD', url, now:Date }) -> string (CRLF line endings)
 * DTSTART is a floating local time (no TZID, no Z) so it fires at that wall-clock time wherever you are.
 * v8: `times` (or `morning`) adds one repeating event per time — a morning nudge + the evening reminder.
 */
export function buildICS({ time = '20:00', times = null, morning = '', startDate = localDateStr(), url = '', now = new Date(),
  title = '話し日記 — speak today’s entry', durationMin = 10 } = {}) {
  const ymd = startDate.replace(/-/g, '');
  const list = Array.isArray(times) && times.filter(isTime).length
    ? [...new Set(times.filter(isTime).map((t) => t.trim()))].map((t, i, a) => ({ time: t, slot: a.length > 1 ? (i === 0 ? 'morning' : 'evening') : '' }))
    : morning && isTime(morning) ? reminderSlots({ reminderTime: time, reminderMorning: morning }).map((s) => ({ ...s, slot: s.slot }))
      : [{ time, slot: '' }];
  const multi = list.length > 1;
  const urlLine = url ? '\n' + url : '';
  const events = list.flatMap(({ time: t, slot }) => veventLines({
    time: t, ymd, now, url, durationMin, slot: multi ? slot : '',
    title: multi && slot === 'morning' ? '話し日記 — a quick entry before the day starts' : title,
    desc: multi && slot === 'morning'
      ? `A few minutes of Japanese now: today’s prompt, or type it in quiet mode on the train.${urlLine}`
      : `Open Hanashi Nikki and record at least a minute of Japanese.${urlLine}`,
    alarm: multi && slot === 'morning' ? '話し日記: 今日のお題、もう見た？' : '話し日記: time to speak today’s entry',
  }));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hanashi Nikki//Daily reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}

/** Trigger a download of the .ics file. */
export function downloadICS(opts) {
  const text = buildICS(opts);
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hanashi-nikki-reminder.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Pure decision: should a reminder notification be shown now? */
export function shouldNotify({ now = new Date(), reminderTime = '20:00', todayDone = false,
  permission = 'default', lastNotifiedDate = null } = {}) {
  if (todayDone || permission !== 'granted') return false;
  const today = localDateStr(now);
  if (lastNotifiedDate === today) return false;
  const [hh, mm] = String(reminderTime || '20:00').split(':').map((x) => parseInt(x, 10) || 0);
  return now.getHours() * 60 + now.getMinutes() >= hh * 60 + mm;
}

/**
 * v8 two reminders: which slot (if any) to notify for now -> 'morning' | 'evening' | null.
 * The latest slot whose time has passed wins; each slot fires at most once a day (`last` = { morning:date, evening:date }).
 * Opening the app at 21:00 having missed the morning shows only the evening nudge.
 */
export function slotToNotify({ now = new Date(), reminderTime = '20:00', reminderMorning = '', todayDone = false,
  permission = 'default', last = {} } = {}) {
  if (todayDone || permission !== 'granted') return null;
  const today = localDateStr(now);
  const cur = now.getHours() * 60 + now.getMinutes();
  const passed = reminderSlots({ reminderTime, reminderMorning }).filter((s) => {
    const [h, m] = s.time.split(':').map(Number);
    return cur >= h * 60 + m;
  });
  const s = passed[passed.length - 1];
  if (!s) return null;
  if (last?.[s.slot] === today) return null;
  if (s.slot === 'morning' && last?.evening === today) return null;
  return s.slot;
}

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

const LAST_KEY = 'hn-last-notified';         // evening (and the old single reminder): 'YYYY-MM-DD'
const LAST_MORNING_KEY = 'hn-last-notified-am';
const NOTE_TEXT = {
  morning: 'おはよう！今日のお題、もう見た？ 電車の中なら静かモードで書いてもOK。 (Today’s prompt is waiting)',
  evening: 'まだ今日の日記を話していませんよ。1分だけ話しましょう！ (No entry yet today)',
};

/**
 * Call on app open / visibilitychange. Shows a notification through the SW registration
 * if a reminder time (morning and/or evening) has passed, no qualifying entry today, and permission is granted.
 */
export async function checkReminder({ reminderTime, reminderMorning = '', todayDone }) {
  updateBadge(todayDone);
  if (!notificationsSupported()) return false;
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const last = { evening: get(LAST_KEY), morning: get(LAST_MORNING_KEY) };
  const slot = slotToNotify({ now: new Date(), reminderTime, reminderMorning, todayDone,
    permission: Notification.permission, last });
  if (!slot) return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('話し日記', {
      body: NOTE_TEXT[slot] || NOTE_TEXT.evening,
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      tag: 'hn-daily',
      data: { url: './#/today' },
    });
    try { localStorage.setItem(slot === 'morning' ? LAST_MORNING_KEY : LAST_KEY, localDateStr()); } catch { /* ignore */ }
    return true;
  } catch (e) {
    console.warn('notification failed', e);
    return false;
  }
}

export async function setAppBadge(n = 1) {
  try { if (navigator.setAppBadge) await navigator.setAppBadge(n); } catch { /* unsupported */ }
}
export async function clearAppBadge() {
  try { if (navigator.clearAppBadge) await navigator.clearAppBadge(); } catch { /* unsupported */ }
}
export function updateBadge(todayDone) {
  return todayDone ? clearAppBadge() : setAppBadge(1);
}

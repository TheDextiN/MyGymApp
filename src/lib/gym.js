// Time spent at the gym. data.gym = [{ s, e }]: start and end in ms; e is null while the timer runs.
// A session counts for the day it started on. Every function returns new data (nothing is mutated).
import { dateKey, parseDateKey } from "../../shared/workout.js";

const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
export const MAX_SESSION = 6 * 60 * MIN; // longer than this: probably forgot to stop

export const running = data => (data.gym || []).find(x => x.e == null) || null;
export const length = (x, now = Date.now()) => Math.max(0, (x.e ?? now) - x.s);

export function startGym(data, at = Date.now()) {
  if (running(data)) return data;
  return { ...data, gym: [...(data.gym || []), { s: at, e: null }] };
}
export function stopGym(data, at = Date.now()) {
  return { ...data, gym: (data.gym || []).map(x => (x.e == null ? { ...x, e: Math.max(x.s, at) } : x)) };
}
// Change or delete one session, found by its start time
export const updateSession = (data, s, patch) => ({ ...data, gym: (data.gym || []).map(x => (x.s === s ? { ...x, ...patch } : x)) });
export const removeSession = (data, s) => ({ ...data, gym: (data.gym || []).filter(x => x.s !== s) });

// "1h 05m", "42m", "35s"
export function formatDuration(ms) {
  const m = Math.round(ms / MIN);
  if (ms < MIN) return `${Math.max(0, Math.round(ms / 1000))}s`;
  return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`;
}
// Live clock: "1:05:09" or "5:09"
export function clock(ms) {
  const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return (h ? `${h}:${String(m).padStart(2, "0")}` : String(m)) + `:${String(s).padStart(2, "0")}`;
}

// Total time per day: Map "Y-M-D" → ms (finished sessions, plus the running one up to now)
export function timeByDay(data, now = Date.now()) {
  const days = new Map();
  for (const x of data.gym || []) { const k = dateKey(new Date(x.s)); days.set(k, (days.get(k) || 0) + length(x, now)); }
  return days;
}

// Sessions of one day, oldest first
export const sessionsOn = (data, key) => (data.gym || []).filter(x => dateKey(new Date(x.s)) === key).sort((a, b) => a.s - b.s);

// When sets were ticked on a day (each finished set keeps its time as t): { first, last } in ms, or null
export function setTimes(data, key) {
  const t = Object.values(data.logs?.[key] || {}).flat().map(s => s?.d && s.t).filter(Boolean);
  return t.length ? { first: Math.min(...t), last: Math.max(...t) } : null;
}

const mondayOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
const avg = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

// Everything the stats card shows.
//   week:      ms per day this week, Monday first
//   weekTotal, weekAvg (per gym day this week), lastWeekAvg, avg (per gym day, last 30 days, not counting today)
//   today, best: { ms, key } longest single day ever, days: number of gym days ever
export function gymStats(data, now = Date.now()) {
  const byDay = timeByDay(data, now), today = new Date(now), todayKey = dateKey(today);
  const monday = mondayOf(today);
  const keyAt = (base, i) => dateKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i));
  const week = Array.from({ length: 7 }, (_, i) => byDay.get(keyAt(monday, i)) || 0);
  const lastWeek = Array.from({ length: 7 }, (_, i) => byDay.get(keyAt(monday, i - 7)) || 0);
  const recent = [...byDay].filter(([k]) => k !== todayKey && now - parseDateKey(k) < 30 * DAY).map(([, ms]) => ms);
  let best = { ms: 0, key: null };
  for (const [key, ms] of byDay) if (ms > best.ms) best = { ms, key };
  return {
    week, weekTotal: week.reduce((a, b) => a + b, 0),
    weekAvg: avg(week.filter(Boolean)), lastWeekAvg: avg(lastWeek.filter(Boolean)),
    avg: avg(recent), today: byDay.get(todayKey) || 0, best, days: byDay.size,
  };
}

// Before a session is saved: how it compares. { longest: bool, diff: ms vs average or null }
export function compareDay(data, key, ms, now = Date.now()) {
  const others = [...timeByDay(data, now)].filter(([k]) => k !== key).map(([, v]) => v);
  const recent = [...timeByDay(data, now)].filter(([k]) => k !== key && now - parseDateKey(k) < 30 * DAY).map(([, v]) => v);
  return { longest: others.length > 0 && ms > Math.max(...others), diff: recent.length ? ms - avg(recent) : null };
}

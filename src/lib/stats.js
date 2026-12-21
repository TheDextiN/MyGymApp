// Training history: streaks, the heatmap, "last time" and weight suggestions.
import { dateKey, parseDateKey, exercisesDone } from "../../shared/workout.js";
import { timeByDay } from "./gym.js";

const mondayOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Map of "Y-M-D" → number of exercises done, for every day with training
export function activity(data) {
  const days = new Map();
  for (const key of new Set([...Object.keys(data.done), ...Object.keys(data.logs || {})])) {
    const n = exercisesDone(data, key);
    if (n) days.set(key, n);
  }
  return days;
}

// Weeks in a row with at least `goal` training days. The running week counts once the goal is met
// and never breaks the streak while it is still in progress.
export function streaks(days, goal, today) {
  const daysTrained = monday => { let n = 0; for (let i = 0; i < 7; i++) if (days.has(dateKey(addDays(monday, i)))) n++; return n; };
  const thisMonday = mondayOf(today);
  const thisWeek = daysTrained(thisMonday);

  let current = thisWeek >= goal ? 1 : 0;
  for (let w = addDays(thisMonday, -7), i = 0; i < 520 && daysTrained(w) >= goal; w = addDays(w, -7), i++) current++;

  const first = [...days.keys()].map(parseDateKey).sort((a, b) => a - b)[0];
  let best = 0, run = 0;
  if (first) for (let w = mondayOf(first); w <= thisMonday; w = addDays(w, 7)) { run = daysTrained(w) >= goal ? run + 1 : 0; best = Math.max(best, run); }
  return { current, best: Math.max(best, current), thisWeek };
}

// Finished sets of an exercise per session before a day, newest first: [{ date, sets }]
function sessionsBefore(logs, exerciseKey, beforeKey) {
  const before = parseDateKey(beforeKey);
  return Object.entries(logs || {})
    .map(([key, day]) => ({ date: parseDateKey(key), sets: (day[exerciseKey] || []).filter(s => s.d) }))
    .filter(s => s.sets.length && s.date < before)
    .sort((a, b) => b.date - a.date);
}

// The most recent session of an exercise before a day: { sets, label } or null
export function lastSession(logs, exerciseKey, beforeKey) {
  const s = sessionsBefore(logs, exerciseKey, beforeKey)[0];
  return s ? { sets: s.sets, label: s.date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) } : null;
}

// Read a reps target: 10, "6–10", "8–12 each side" or "30–60 sec" → { low, high, timed }, or null without a number
export function repRange(reps) {
  const m = String(reps ?? "").match(/(\d+)(?:\s*[-–]\s*(\d+))?/);
  return m && { low: +m[1], high: +(m[2] || m[1]), timed: /sec|min/i.test(reps) };
}

// Progressive overload: if the last 2 sessions hit the top of the rep range on every planned set, at the same weight,
// suggest the next weight (legs +5 kg, everything else +2.5 kg). Returns { from, to, step } or null.
export function nextWeight(logs, exerciseKey, beforeKey, { sets, reps, group }) {
  const target = repRange(reps), needSets = Number(sets) || 1;
  if (!target?.high || target.timed) return null; // timed or "max" reps
  const sessions = sessionsBefore(logs, exerciseKey, beforeKey).slice(0, 2);
  if (sessions.length < 2) return null;
  const weightOf = s => Math.min(...s.sets.map(x => Number(x.w) || 0));
  const allReps = s => s.sets.length >= needSets && s.sets.every(x => Number(x.r) >= target.high);
  const w = weightOf(sessions[0]);
  if (!w || !sessions.every(allReps) || weightOf(sessions[1]) !== w) return null;
  const step = group === "Legs" ? 5 : 2.5;
  return { from: w, to: Math.round((w + step) * 100) / 100, step };
}

// ---------- Exercise progress and personal records ----------

// Estimated one-rep max (Epley). Only for sets with a weight and reps.
export function oneRepMax(w, r) {
  w = Number(w) || 0; r = Number(r) || 0;
  if (!w || !r) return 0;
  return Math.round((r === 1 ? w : w * (1 + r / 30)) * 10) / 10;
}

// How good a set is: weighted sets by estimated 1RM, bodyweight sets by reps. Different kinds never compare.
const score = s => (Number(s.w) > 0 ? { kind: "w", v: oneRepMax(s.w, s.r) } : { kind: "r", v: Number(s.r) || 0 });

// Every session of an exercise, oldest first: [{ key, date, sets, top, e1rm, volume, reps }]
export function exerciseHistory(logs, exerciseKey) {
  return Object.entries(logs || {})
    .map(([key, day]) => ({ key, date: parseDateKey(key), sets: (day[exerciseKey] || []).filter(s => s.d) }))
    .filter(s => s.sets.length)
    .sort((a, b) => a.date - b.date)
    .map(s => ({
      ...s,
      top: Math.max(0, ...s.sets.map(x => Number(x.w) || 0)),
      e1rm: Math.max(0, ...s.sets.map(x => oneRepMax(x.w, x.r))),
      volume: s.sets.reduce((t, x) => t + (Number(x.w) || 0) * (Number(x.r) || 0), 0),
      reps: Math.max(0, ...s.sets.map(x => Number(x.r) || 0)),
    }));
}

// All-time bests of an exercise: { weight, e1rm, volume, reps, sessions } (0 when there is none)
export function personalRecords(history) {
  const best = f => Math.max(0, ...history.map(f));
  return { weight: best(s => s.top), e1rm: best(s => s.e1rm), volume: best(s => s.volume), reps: best(s => s.reps), sessions: history.length };
}

// Is this just-finished set a new personal record? It must beat every other finished set of the exercise
// (any day, including earlier sets today), and there must be an earlier session to beat.
// Returns { kind: "w" | "r", value } or null.
export function isNewRecord(logs, exerciseKey, dayKey, setIndex, set) {
  const mine = score(set);
  if (!mine.v) return null;
  let earlierSession = false, beaten = true;
  for (const [key, day] of Object.entries(logs || {})) {
    (day[exerciseKey] || []).forEach((s, i) => {
      if (!s.d || (key === dayKey && i === setIndex)) return;
      if (key !== dayKey && parseDateKey(key) < parseDateKey(dayKey)) earlierSession = true;
      const other = score(s);
      if (other.kind === mine.kind && other.v >= mine.v) beaten = false;
    });
  }
  return earlierSession && beaten ? { kind: mine.kind, value: mine.v } : null;
}

// Training days, newest first: [{ key, date, exercises: [[exerciseKey, sets]], ticked, sets, volume, time }]
// time = ms at the gym that day (gym timer)
export function workoutDays(data, now = Date.now()) {
  const time = timeByDay(data, now);
  return [...new Set([...Object.keys(data.done || {}), ...Object.keys(data.logs || {}), ...time.keys()])]
    .map(key => {
      const exercises = Object.entries(data.logs?.[key] || {}).filter(([, sets]) => sets.some(s => s.d));
      const done = exercises.flatMap(([, sets]) => sets.filter(s => s.d));
      return {
        key, date: parseDateKey(key), exercises,
        ticked: data.done?.[key]?.length || 0,
        sets: done.length,
        volume: done.reduce((t, s) => t + (Number(s.w) || 0) * (Number(s.r) || 0), 0),
        time: time.get(key) || 0,
      };
    })
    .filter(d => d.exercises.length || d.ticked || d.time)
    .sort((a, b) => b.date - a.date);
}

// Training history: streaks, the heatmap, "last time" and weight suggestions.
import { dateKey, parseDateKey, exercisesDone } from "../../shared/workout.js";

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

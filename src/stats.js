import { parseKey } from "./dates.js";

// Streaks + month heatmap, built from completed exercises (S.done) and logged sets (S.logs).
export const key = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const monday = d => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// How much was done each day: completed exercises, or logged exercises if none were ticked
export function activity(S) {
  const m = new Map();
  for (const [k, ids] of Object.entries(S.done)) if (ids.length) m.set(k, ids.length);
  for (const [k, ex] of Object.entries(S.logs || {})) {
    const n = Object.values(ex).filter(rows => rows.some(r => r.d)).length;
    if (n > (m.get(k) || 0)) m.set(k, n);
  }
  return m;
}

export function streaks(act, goal, now) {
  const daysIn = mon => { let n = 0; for (let i = 0; i < 7; i++) if (act.has(key(addDays(mon, i)))) n++; return n; };
  const thisMon = monday(now);
  const thisWeek = daysIn(thisMon);
  // Current streak: the running week counts once the goal is met, and never breaks it while in progress
  let current = thisWeek >= goal ? 1 : 0;
  for (let w = addDays(thisMon, -7), i = 0; i < 520 && daysIn(w) >= goal; w = addDays(w, -7), i++) current++;
  // Best streak over all history
  const first = [...act.keys()].map(parseKey).sort((a, b) => a - b)[0];
  let best = 0, run = 0;
  if (first) for (let w = monday(first); w <= thisMon; w = addDays(w, 7)) { run = daysIn(w) >= goal ? run + 1 : 0; best = Math.max(best, run); }
  return { current, best: Math.max(best, current), thisWeek };
}

// Workout helpers shared by the app (src/) and the server (api/). Plain JavaScript, no dependencies.

// Days are stored under keys like "2026-12-17" (month and day are not zero-padded).
export const dateKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const parseDateKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };

// Name a day after its muscle groups, most frequent first: "Chest Day", "Core & Cardio Day", "Full Body Day".
export function dayTitle(exercises) {
  const count = new Map();
  for (const e of exercises) count.set(e.group, (count.get(e.group) || 0) + 1);
  const groups = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);
  if (!groups.length) return "Rest Day";
  return groups.length > 2 ? "Full Body Day" : groups.join(" & ") + " Day";
}

// How many exercises were done on a day: ticked off, or with at least one finished set.
export function exercisesDone(data, key) {
  const ticked = data?.done?.[key]?.length || 0;
  const logged = Object.values(data?.logs?.[key] || {}).filter(sets => sets.some(s => s.d)).length;
  return Math.max(ticked, logged);
}

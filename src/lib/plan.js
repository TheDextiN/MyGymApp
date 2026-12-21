// Changes to the weekly plan and to a day's progress. Each function returns new data (nothing is mutated).
import { defaultData } from "./storage.js";

const uid = () => Date.now() + Math.random().toString(36).slice(2, 5);
export const customKey = name => "c:" + name;

const setDay = (data, day, list) => ({ ...data, plan: { ...data.plan, [day]: list } });

// Add a library exercise to a day, starting from the Settings defaults
export function addExercise(data, day, ex) {
  const list = data.plan[day] || [];
  if (list.some(x => x.key === ex.key)) return data;
  const d = data.defaults;
  return setDay(data, day, [...list, { uid: uid(), key: ex.key, name: ex.name, group: ex.group, sets: d.sets || ex.sets, reps: d.reps || ex.reps }]);
}

// Save a custom exercise (once) and add it to a day
export function addCustomExercise(data, day, { name, sets, reps }) {
  const key = customKey(name), list = data.plan[day] || [];
  const custom = data.custom.some(x => x.name === name) ? data.custom : [...data.custom, { name, sets, reps }];
  if (list.some(x => x.key === key)) return { ...data, custom };
  return { ...setDay(data, day, [...list, { uid: uid(), key, name, group: "Custom", sets, reps }]), custom };
}

export const removeExercise = (data, day, id) => setDay(data, day, (data.plan[day] || []).filter(x => x.uid !== id));

// Tick an exercise on or off for a date. `force` sets it to a given state instead of flipping it.
export function setDone(data, key, id, force) {
  const ids = data.done[key] || [];
  const on = force ?? !ids.includes(id);
  const next = on ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter(x => x !== id);
  return { ...data, done: { ...data.done, [key]: next } };
}

export const setSets = (data, key, exerciseKey, sets) => ({ ...data, logs: { ...data.logs, [key]: { ...(data.logs[key] || {}), [exerciseKey]: sets } } });

// Put the Settings defaults on every exercise of every day (and drop any per-exercise weight)
export function applyDefaultsToAll(data) {
  const d = data.defaults;
  const plan = Object.fromEntries(Object.entries(data.plan).map(([day, list]) =>
    [day, list.map(({ w, ...x }) => ({ ...x, sets: d.sets || x.sets, reps: d.reps || x.reps }))]));
  return { ...data, plan };
}

export const resetPlan = data => ({ ...data, plan: defaultData().plan });

// Delete everything logged for an exercise on a date
export function removeLog(data, key, exerciseKey) {
  const { [exerciseKey]: _, ...rest } = data.logs[key] || {};
  const logs = { ...data.logs };
  if (Object.keys(rest).length) logs[key] = rest; else delete logs[key];
  return { ...data, logs };
}

import defaults from "./defaultPlan.js";

export const DN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const KEY = "gym-v2";

// logs: { "Y-M-D": { exerciseKey: [{ w, r, d }] } } · rest: rest timer length in seconds
// defaults: sets / reps / weight used for every exercise unless it has its own
// goal: training days per week needed to keep the streak going
export const norm = s => ({ plan: {}, done: {}, custom: [], logs: {}, rest: 90, goal: 3, ...s, defaults: { sets: 3, reps: 10, w: "", ...s?.defaults } });
export const defaultState = () => norm({ plan: structuredClone(defaults) });
export const hasPlan = s => Object.values(s.plan).some(p => p.length);

// Each username gets its own copy on the device, so people sharing a phone don't mix data
const keyFor = user => (user ? `${KEY}:${user.toLowerCase()}` : KEY);
export function loadLocal(user) {
  try { return norm(JSON.parse(localStorage.getItem(keyFor(user)) || "{}")); } catch { return norm({}); }
}
export function saveLocal(s, user) {
  try { localStorage.setItem(keyFor(user), JSON.stringify(s)); } catch { /* storage unavailable */ }
}

// Guests (database on, no username): data lives only for this browser session
const GUEST = "gym-guest";
export function loadGuest() {
  try { const s = JSON.parse(sessionStorage.getItem(GUEST)); return s ? norm(s) : null; } catch { return null; }
}
export function saveGuest(s) {
  try { s ? sessionStorage.setItem(GUEST, JSON.stringify(s)) : sessionStorage.removeItem(GUEST); } catch { /* unavailable */ }
}

// Session: { username, token } for this device
const SESSION = "gym-session";
export const getSession = () => { try { return JSON.parse(localStorage.getItem(SESSION)); } catch { return null; } };
export const setSession = s => (s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION));

async function call(url, method, body) {
  const s = getSession();
  const r = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", ...(s ? { "X-User": s.username, "X-Token": s.token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => { throw Object.assign(new Error("no api"), { status: 0 }); });
  if (!r.ok) throw Object.assign(new Error(data.error || r.status), { status: r.status });
  return data;
}
export const api = (method, body) => call("/api/state", method, body);
export const userApi = body => call("/api/user", "POST", body);
export const checkName = name => call("/api/user?name=" + encodeURIComponent(name), "GET");

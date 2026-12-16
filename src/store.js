import defaults from "./defaultPlan.js";

export const DN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const KEY = "gym-v2";

export const norm = s => ({ plan: {}, done: {}, custom: [], ...s });
export const defaultState = () => ({ plan: structuredClone(defaults), done: {}, custom: [] });
export const hasPlan = s => Object.values(s.plan).some(p => p.length);

export function loadLocal() {
  try { return norm(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { return norm({}); }
}
export function saveLocal(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
}

let token = localStorage.getItem("gym-token") || "";
export async function api(method, body) {
  const r = await fetch("/api/state", {
    method,
    headers: { "Content-Type": "application/json", "X-Auth": token },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) {
    const p = prompt("Password");
    if (p === null) throw new Error("auth");
    token = p;
    localStorage.setItem("gym-token", p);
    return api(method, body);
  }
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

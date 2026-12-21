// Calls to the server (api/ folder). Errors carry .status: 0 means the server couldn't be reached.
import { getSession } from "./storage.js";

async function request(url, method = "GET", body) {
  const session = getSession();
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", ...(session ? { "X-User": session.username, "X-Token": session.token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => { throw Object.assign(new Error("Can't reach the server."), { status: 0 }); });
  if (!res.ok) throw Object.assign(new Error(json.error || res.status), { status: res.status });
  return json;
}

// App data of the signed-in user
export const loadData = () => request("/api/state");
export const saveData = data => request("/api/state", "PUT", data);

// Usernames and PINs
export const checkUsername = name => request("/api/user?name=" + encodeURIComponent(name));
export const createUser = (username, data) => request("/api/user", "POST", { action: "create", username, state: data });
export const signInWithPin = (username, pin) => request("/api/user", "POST", { action: "login", username, pin });
export const setPin = pin => request("/api/user", "POST", { action: "setPin", pin });
export const signOut = () => request("/api/user", "POST", { action: "logout" });

// Training-day reminders
export const reminderInfo = () => request("/api/push");
export const subscribeReminders = (sub, hour, tz) => request("/api/push", "POST", { action: "subscribe", sub, hour, tz });
export const unsubscribeReminders = endpoint => request("/api/push", "POST", { action: "unsubscribe", endpoint });
export const testReminder = () => request("/api/push", "POST", { action: "test" });

// Admin section (admins only; the server checks)
export const adminUsers = () => request("/api/admin");
export const adminUser = name => request("/api/admin?user=" + encodeURIComponent(name));
export const adminAction = (action, username) => request("/api/admin", "POST", { action, username });

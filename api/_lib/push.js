// Web Push helpers for training-day reminders.
// Environment: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: address).
import * as webpush from "web-push";

export const pushReady = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (pushReady) webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

// Send one notification. Returns "ok", "gone" (the subscription expired: remove it) or "error".
export async function send(sub, payload) {
  try { await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 3 * 3600 }); return "ok"; }
  catch (e) { return e.statusCode === 404 || e.statusCode === 410 ? "gone" : "error"; }
}

// Send to all of a user's devices; returns how many arrived and the endpoints to remove
export async function sendAll(subs, payload) {
  const results = await Promise.all(subs.map(s => send(s, payload)));
  return { sent: results.filter(r => r === "ok").length, gone: subs.filter((_, i) => results[i] === "gone").map(s => s.endpoint) };
}

export const validTz = tz => { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; } };

// The user's local date key (same format as the app), hour, and weekday (0 = Monday)
export function localNow(tz, d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23", weekday: "short" }).formatToParts(d).map(x => [x.type, x.value]));
  return { key: `${p.year}-${+p.month}-${+p.day}`, hour: +p.hour, weekday: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday) };
}

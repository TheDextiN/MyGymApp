// Training-day reminder settings for the signed-in user.
//   GET  → { ready, publicKey, hour }   (hour only when signed in)
//   POST { action: "subscribe", sub, hour, tz }  → saves this device's push subscription and the reminder time
//   POST { action: "unsubscribe", endpoint }     → removes this device
//   POST { action: "test" }                      → sends a test notification to this user's devices
import { hasDb, users, auth, fail } from "./_lib/db.js";
import { pushReady, sendAll, validTz } from "./_lib/push.js";

const MAX_DEVICES = 10;

export default async function handler(req, res) {
  const base = { ready: hasDb && pushReady, publicKey: process.env.VAPID_PUBLIC_KEY || null };
  if (!base.ready) return req.method === "GET" ? res.json(base) : res.status(503).json({ error: "Reminders aren't set up on the server yet." });
  try {
    const u = await auth(req);
    if (req.method === "GET") return res.json({ ...base, hour: u?.push?.hour ?? 18 });
    if (!u) return res.status(401).json({ error: "Choose a username first." });
    if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });

    const b = req.body || {};
    const col = await users();

    if (b.action === "subscribe") {
      const sub = b.sub, hour = Number(b.hour);
      if (!sub || typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return res.status(400).json({ error: "invalid subscription" });
      if (!Number.isInteger(hour) || hour < 0 || hour > 23) return res.status(400).json({ error: "invalid hour" });
      if (!validTz(b.tz)) return res.status(400).json({ error: "invalid time zone" });
      const clean = { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } };
      await col.updateOne({ _id: u._id }, { $pull: { "push.subs": { endpoint: clean.endpoint } } });
      await col.updateOne({ _id: u._id }, { $set: { "push.hour": hour, "push.tz": b.tz }, $push: { "push.subs": { $each: [clean], $slice: -MAX_DEVICES } } });
      return res.json({ ok: true });
    }
    if (b.action === "unsubscribe") {
      await col.updateOne({ _id: u._id }, { $pull: { "push.subs": { endpoint: String(b.endpoint || "") } } });
      return res.json({ ok: true });
    }
    if (b.action === "test") {
      const subs = u.push?.subs || [];
      if (!subs.length) return res.status(400).json({ error: "Reminders are off on all your devices." });
      const { sent, gone } = await sendAll(subs, { title: "Gym Planner 💪", body: "Reminders are working. See you at the gym!", url: "/" });
      if (gone.length) await col.updateOne({ _id: u._id }, { $pull: { "push.subs": { endpoint: { $in: gone } } } });
      return res.json({ sent });
    }
    res.status(400).json({ error: "unknown action" });
  } catch (e) {
    fail(res, e);
  }
}

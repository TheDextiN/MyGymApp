// Sends "It's Chest Day 💪" reminders. Call it every hour (see README):
//   GET /api/cron   with header  Authorization: Bearer <CRON_SECRET>   (or ?key=<CRON_SECRET>)
// A user gets at most one reminder a day: within 3 hours after their chosen time, only on days with
// exercises planned, and only if they haven't trained yet that day.
import crypto from "node:crypto";
import { hasDb, users, fail } from "./_lib/db.js";
import { pushReady, sendAll, localNow } from "./_lib/push.js";
import { dayTitle, exercisesDone } from "../shared/workout.js";

const WINDOW_HOURS = 3;

function allowed(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = String(req.headers.authorization || "").replace(/^Bearer /, "") || String(req.query.key || "");
  const a = Buffer.from(got), b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (!allowed(req)) return res.status(401).json({ error: "unauthorized" });
  if (!hasDb || !pushReady) return res.status(503).json({ error: "database or push keys not configured" });
  try {
    const col = await users();
    let sent = 0, checked = 0;
    const withReminders = col.find({ "push.subs.0": { $exists: true } }, { projection: { push: 1, "state.plan": 1, "state.done": 1, "state.logs": 1 } });
    for await (const u of withReminders) {
      checked++;
      const { hour, tz, subs, lastSent } = u.push;
      const t = localNow(tz);
      if (t.hour < hour || t.hour >= hour + WINDOW_HOURS || lastSent === t.key) continue;
      const plan = u.state?.plan?.[t.weekday] || [];
      if (!plan.length || exercisesDone(u.state, t.key)) continue;

      const result = await sendAll(subs, { title: `It's ${dayTitle(plan)} 💪`, body: `${plan.length} exercise${plan.length > 1 ? "s" : ""} planned. Tap to start your workout.`, url: "/" });
      sent += result.sent;
      const pull = result.gone.length ? { $pull: { "push.subs": { endpoint: { $in: result.gone } } } } : {};
      await col.updateOne({ _id: u._id }, { $set: { "push.lastSent": t.key }, ...pull });
    }
    res.json({ checked, sent });
  } catch (e) {
    fail(res, e);
  }
}

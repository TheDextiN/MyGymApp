// Vercel serverless function: the admin section. Only for users listed in ADMIN_USERS who have a PIN (see isAdmin).
//   GET                         → { users: [summary...] }            every account, most recently active first
//   GET ?user=name              → { user: summary, state }           one account with its full app data (read only)
//   POST { action: "unlock", username }      → clears wrong-PIN lockout
//   POST { action: "resetPin", username }    → removes the PIN, so the owner can set a new one on a signed-in device
//   POST { action: "signOutAll", username }  → signs the account out on every device
//   POST { action: "delete", username }      → deletes the account and all its data
// Admins can't reset, sign out or delete their own account here.
import { hasDb, users, auth, isAdmin, idOf, fail } from "./_lib/db.js";
import { exercisesDone, parseDateKey } from "../shared/workout.js";

// What the list shows about an account. Never includes PIN hashes or device tokens.
function summary(u) {
  const state = u.state || {};
  const days = [...new Set([...Object.keys(state.done || {}), ...Object.keys(state.logs || {})])].filter(k => exercisesDone(state, k));
  const last = days.map(parseDateKey).sort((a, b) => b - a)[0] || null;
  const sets = Object.values(state.logs || {}).flatMap(day => Object.values(day).flat()).filter(s => s?.d).length;
  return {
    username: u.name,
    admin: isAdmin(u),
    createdAt: u.createdAt || null,
    updatedAt: u.updatedAt || null,
    hasPin: !!u.pin,
    locked: !!(u.lockUntil && u.lockUntil > new Date()),
    devices: (u.tokens || []).length,
    reminders: (u.push?.subs || []).length,
    workouts: days.length,
    lastWorkout: last,
    sets,
  };
}

export default async function handler(req, res) {
  if (!hasDb) return res.status(503).json({ error: "no database configured" });
  try {
    const me = await auth(req);
    if (!isAdmin(me)) return res.status(403).json({ error: "Admins only." });
    const col = await users();

    if (req.method === "GET") {
      if (req.query.user) {
        const u = await col.findOne({ _id: idOf(req.query.user) });
        if (!u) return res.status(404).json({ error: "No user with that name." });
        return res.json({ user: summary(u), state: u.state || null });
      }
      const all = await col.find({}, { projection: { name: 1, createdAt: 1, updatedAt: 1, pin: 1, lockUntil: 1, tokens: 1, "push.subs": 1, "state.logs": 1, "state.done": 1 } }).toArray();
      const list = all.map(summary).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return res.json({ users: list });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });

    const b = req.body || {};
    const id = idOf(b.username || "");
    if (id === me._id) return res.status(400).json({ error: "You can't do that to your own account here." });
    const target = await col.findOne({ _id: id }, { projection: { _id: 1 } });
    if (!target) return res.status(404).json({ error: "No user with that name." });

    if (b.action === "unlock") await col.updateOne({ _id: id }, { $set: { failed: 0, lockUntil: null } });
    else if (b.action === "resetPin") await col.updateOne({ _id: id }, { $unset: { pin: "" }, $set: { failed: 0, lockUntil: null } });
    else if (b.action === "signOutAll") await col.updateOne({ _id: id }, { $set: { tokens: [] } });
    else if (b.action === "delete") await col.deleteOne({ _id: id });
    else return res.status(400).json({ error: "unknown action" });
    console.log("[admin]", me._id, b.action, id);
    res.json({ ok: true });
  } catch (e) {
    fail(res, e);
  }
}

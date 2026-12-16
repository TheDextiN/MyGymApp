// Usernames without passwords: a free username is claimed instantly; a taken one needs its 4-digit PIN.
//   GET  /api/user?name=x                         → { storage, exists, hasPin }
//   POST /api/user { action: "create", username, state }   → { username, token, hasPin }
//   POST /api/user { action: "login", username, pin }      → { username, token, hasPin, state }
//   POST /api/user { action: "setPin", pin }  (X-User/X-Token) → { hasPin: true }  — only if no PIN yet
//   POST /api/user { action: "logout" }        (X-User/X-Token) → { ok }
import { hasDb, users, NAME_RE, PIN_RE, idOf, newToken, tokenHash, hashPin, checkPin, auth, cleanState, publicUser } from "./_db.js";

const MAX_TRIES = 5, LOCK_MS = 15 * 60 * 1000, MAX_DEVICES = 10;

export default async function handler(req, res) {
  if (!hasDb) return res.json({ storage: false });
  try {
    const col = await users();

    if (req.method === "GET") {
      const name = String(req.query.name || "");
      if (!NAME_RE.test(name)) return res.status(400).json({ error: "Use 3–20 letters, numbers, _ . or -" });
      const u = await col.findOne({ _id: idOf(name) }, { projection: { pin: 1 } });
      return res.json({ storage: true, exists: !!u, hasPin: !!u?.pin });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });

    const b = req.body || {};
    const token = newToken();

    if (b.action === "create") {
      const name = String(b.username || "");
      if (!NAME_RE.test(name)) return res.status(400).json({ error: "Use 3–20 letters, numbers, _ . or -" });
      try {
        await col.insertOne({ _id: idOf(name), name, tokens: [tokenHash(token)], state: cleanState(b.state), createdAt: new Date(), updatedAt: new Date() });
      } catch (e) {
        if (e.code === 11000) return res.status(409).json({ error: "That username is taken. Choose a different one." });
        throw e;
      }
      return res.json({ username: name, token, hasPin: false });
    }

    if (b.action === "login") {
      const u = await col.findOne({ _id: idOf(b.username) });
      if (!u) return res.status(404).json({ error: "No user with that name." });
      if (!u.pin) return res.status(403).json({ error: "This username has no PIN, so it can only be used on the device that created it. Choose a different username." });
      if (u.lockUntil && u.lockUntil > new Date()) {
        const min = Math.ceil((u.lockUntil - Date.now()) / 60000);
        return res.status(429).json({ error: `Too many wrong PINs. Try again in ${min} min.` });
      }
      if (!PIN_RE.test(String(b.pin)) || !checkPin(b.pin, u.pin)) {
        const tries = (u.failed || 0) + 1;
        await col.updateOne({ _id: u._id }, tries >= MAX_TRIES ? { $set: { failed: 0, lockUntil: new Date(Date.now() + LOCK_MS) } } : { $set: { failed: tries } });
        return res.status(401).json({ error: tries >= MAX_TRIES ? "Too many wrong PINs. Locked for 15 min." : `Wrong PIN. ${MAX_TRIES - tries} tries left.` });
      }
      await col.updateOne({ _id: u._id }, { $set: { failed: 0, lockUntil: null }, $push: { tokens: { $each: [tokenHash(token)], $slice: -MAX_DEVICES } } });
      return res.json({ ...publicUser(u), token, state: u.state });
    }

    // The rest need a signed-in device
    const u = await auth(req);
    if (!u) return res.status(401).json({ error: "signed out" });

    if (b.action === "setPin") {
      if (!PIN_RE.test(String(b.pin))) return res.status(400).json({ error: "The PIN must be 4 digits." });
      // The filter makes sure an existing PIN can never be replaced
      const r = await col.updateOne({ _id: u._id, pin: { $exists: false } }, { $set: { pin: hashPin(String(b.pin)) } });
      if (!r.modifiedCount) return res.status(409).json({ error: "A PIN is already set." });
      return res.json({ hasPin: true });
    }
    if (b.action === "logout") {
      await col.updateOne({ _id: u._id }, { $pull: { tokens: tokenHash(req.headers["x-token"]) } });
      return res.json({ ok: true });
    }
    res.status(400).json({ error: "unknown action" });
  } catch {
    res.status(500).json({ error: "Server error. Try again." });
  }
}

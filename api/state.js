// Vercel serverless function: reads / saves the signed-in user's app state in MongoDB.
//   GET → { storage, state, username, hasPin }    PUT (state) → { ok }
// Without MONGODB_URI it answers { storage: false } and the app saves on the device only.
import { hasDb, users, auth, cleanState, publicUser } from "./_db.js";

export default async function handler(req, res) {
  if (!hasDb) {
    return req.method === "GET" ? res.json({ state: null, storage: false }) : res.status(503).json({ error: "no database configured" });
  }
  try {
    const u = await auth(req);
    if (!u) return res.status(401).json({ error: "signed out", storage: true });

    if (req.method === "GET") return res.json({ storage: true, state: u.state ?? null, ...publicUser(u) });
    if (req.method === "PUT") {
      const state = cleanState(req.body);
      if (!state) return res.status(400).json({ error: "invalid state" });
      await (await users()).updateOne({ _id: u._id }, { $set: { state, updatedAt: new Date() } });
      return res.json({ ok: true });
    }
    res.status(405).json({ error: "method not allowed" });
  } catch {
    res.status(500).json({ error: "server error" });
  }
}

// Vercel serverless function: stores one person's plan as JSON in Postgres.
// Set DATABASE_URL (Neon, Supabase, ...) in Vercel. Without it the app saves on the device only.
import crypto from "node:crypto";
import pg from "pg";

const url = process.env.DATABASE_URL;
const pool = url ? new pg.Pool({ connectionString: url, ssl: { rejectUnauthorized: false }, max: 1 }) : null;
let ready;
const init = () => (ready ||= pool.query("CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY, data JSONB NOT NULL)"));

function authorized(req) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return true;
  const got = Buffer.from(String(req.headers["x-auth"] || ""));
  const want = Buffer.from(pw);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

export default async function handler(req, res) {
  if (!authorized(req)) return res.status(401).json({ error: "unauthorized" });
  if (!pool) {
    return req.method === "GET" ? res.json({ state: null, storage: false }) : res.status(503).json({ error: "no database configured" });
  }
  try {
    await init();
    if (req.method === "GET") {
      const r = await pool.query("SELECT data FROM app_state WHERE id = 1");
      return res.json({ state: r.rows[0]?.data ?? null, storage: true });
    }
    if (req.method === "PUT") {
      const b = req.body;
      if (!b || typeof b !== "object" || typeof b.plan !== "object" || typeof b.done !== "object" || !Array.isArray(b.custom)) {
        return res.status(400).json({ error: "invalid state" });
      }
      await pool.query(
        "INSERT INTO app_state (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data",
        [JSON.stringify({ plan: b.plan, done: b.done, custom: b.custom })]
      );
      return res.json({ ok: true });
    }
    res.status(405).json({ error: "method not allowed" });
  } catch (e) {
    res.status(500).json({ error: "server error" });
  }
}

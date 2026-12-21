// MongoDB access, sign-in checks and error replies shared by the API routes.
// Folders and files starting with "_" are not routes on Vercel.
// Environment: MONGODB_URI (required for accounts), MONGODB_DB (optional, default "gym").
import crypto from "node:crypto";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "gym";
export const hasDb = !!uri;

/* ---------- Connection ---------- */

// One connection, reused while a serverless function stays warm. A failed attempt is dropped so the next request retries.
let clientPromise;
export async function users() {
  clientPromise ||= (async () => {
    const client = await new MongoClient(uri, { maxPoolSize: 3, serverSelectionTimeoutMS: 8000 }).connect();
    await client.db(dbName).collection("users").createIndex({ tokens: 1 });
    return client;
  })().catch(e => { clientPromise = null; throw e; });
  return (await clientPromise).db(dbName).collection("users");
}

/* ---------- Usernames, PINs and device tokens ---------- */

// Usernames: 3–20 letters, numbers, _ . -  and unique regardless of letter case (stored as _id in lower case)
export const NAME_RE = /^[A-Za-z0-9_.-]{3,20}$/;
export const PIN_RE = /^\d{4}$/;
export const idOf = name => String(name).toLowerCase();

// Each signed-in device gets a random token; only its hash is stored
export const newToken = () => crypto.randomBytes(32).toString("hex");
export const tokenHash = t => crypto.createHash("sha256").update(String(t)).digest("hex");

export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  return { salt, hash: crypto.scryptSync(pin, salt, 32).toString("hex") };
}
export function checkPin(pin, stored) {
  return crypto.timingSafeEqual(crypto.scryptSync(String(pin), stored.salt, 32), Buffer.from(stored.hash, "hex"));
}

// The user signed in on this device (X-User / X-Token headers), or null
export async function auth(req) {
  const name = req.headers["x-user"], token = req.headers["x-token"];
  if (!name || !token) return null;
  return (await users()).findOne({ _id: idOf(name), tokens: tokenHash(token) });
}

// Admins: usernames listed in ADMIN_USERS (comma-separated, any letter case), and only once that account has a PIN.
// The PIN rule means a name listed before its owner claimed and protected it grants nothing.
const ADMINS = new Set(String(process.env.ADMIN_USERS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean));
export const isAdmin = u => !!u && ADMINS.has(u._id) && !!u.pin;

export const publicUser = u => ({ username: u.name, hasPin: !!u.pin, ...(isAdmin(u) ? { admin: true } : {}) });

/* ---------- App data ---------- */

// Keep only the known fields of the app's data (see src/lib/storage.js for what each one holds)
export function cleanState(b) {
  if (!b || typeof b !== "object" || typeof b.plan !== "object" || typeof b.done !== "object" || !Array.isArray(b.custom)) return null;
  const { plan, done, custom, logs = {}, rest = 90, defaults = {}, goal = 3 } = b;
  // Gym sessions: keep only well-formed { s, e } entries
  const gym = (Array.isArray(b.gym) ? b.gym : [])
    .filter(x => x && Number.isFinite(x.s) && (x.e === null || Number.isFinite(x.e)))
    .map(x => ({ s: x.s, e: x.e }));
  return { plan, done, custom, logs, gym, rest, defaults, goal };
}

/* ---------- Errors ---------- */

// Log the real error (Vercel → project → Logs) and tell the user what kind of problem it is
export function fail(res, e) {
  console.error("[api]", e?.name, e?.code, e?.message);
  const msg = String(e?.message || "");
  let error = "Server error. Try again.";
  if (e?.name === "MongoParseError" || /Invalid scheme|URI/i.test(msg)) error = "Database setup problem: MONGODB_URI is not a valid connection string.";
  else if (e?.code === 18 || /bad auth|authentication failed/i.test(msg)) error = "Database setup problem: wrong database username or password in MONGODB_URI.";
  else if (/querySrv|ENOTFOUND/i.test(msg)) error = "Database setup problem: the cluster address in MONGODB_URI wasn't found.";
  else if (e?.name === "MongoServerSelectionError" || /timed out|ECONNREFUSED|whitelist|IP/i.test(msg)) error = "Can't reach the database. In MongoDB Atlas → Network Access, allow 0.0.0.0/0.";
  else if (e?.code === 13 || /not authorized/i.test(msg)) error = "Database setup problem: the database user has no permission to read and write.";
  res.status(500).json({ error });
}

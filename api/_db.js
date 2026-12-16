// Shared MongoDB helpers for the API routes (files starting with "_" are not routes on Vercel).
// Set MONGODB_URI in Vercel (e.g. a free MongoDB Atlas cluster). Without it the app saves on the device only.
import crypto from "node:crypto";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
export const hasDb = !!uri;

// Reuse one connection across invocations of a warm serverless function
let clientPromise;
export async function users() {
  clientPromise ||= (async () => {
    const c = await new MongoClient(uri, { maxPoolSize: 3, serverSelectionTimeoutMS: 8000 }).connect();
    await c.db(process.env.MONGODB_DB || "gym").collection("users").createIndex({ tokens: 1 });
    return c;
  })().catch(e => { clientPromise = null; throw e; }); // don't keep a failed connection: retry next request
  const c = await clientPromise;
  return c.db(process.env.MONGODB_DB || "gym").collection("users");
}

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

// Usernames: 3–20 letters, numbers, _ . -  — unique regardless of letter case
export const NAME_RE = /^[A-Za-z0-9_.-]{3,20}$/;
export const PIN_RE = /^\d{4}$/;
export const idOf = name => String(name).toLowerCase();

const sha = s => crypto.createHash("sha256").update(s).digest("hex");
export const newToken = () => crypto.randomBytes(32).toString("hex");
export const tokenHash = t => sha(String(t));

export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  return { salt, hash: crypto.scryptSync(pin, salt, 32).toString("hex") };
}
export function checkPin(pin, p) {
  const got = crypto.scryptSync(String(pin), p.salt, 32);
  return crypto.timingSafeEqual(got, Buffer.from(p.hash, "hex"));
}

// Find the user for a request's X-User / X-Token headers
export async function auth(req) {
  const name = req.headers["x-user"], token = req.headers["x-token"];
  if (!name || !token) return null;
  return (await users()).findOne({ _id: idOf(name), tokens: tokenHash(token) });
}

// Only these fields of the app state are stored
export function cleanState(b) {
  if (!b || typeof b !== "object" || typeof b.plan !== "object" || typeof b.done !== "object" || !Array.isArray(b.custom)) return null;
  const { plan, done, custom, logs = {}, rest = 90, defaults = {}, goal = 3 } = b;
  return { plan, done, custom, logs, rest, defaults, goal };
}

export const publicUser = u => ({ username: u.name, hasPin: !!u.pin });

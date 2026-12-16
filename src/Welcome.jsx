import { useState } from "react";
import { checkName, userApi, setSession, defaultState, norm } from "./store.js";

// Shown in Settings for guests: claim a free username (keeps the current data), or sign in to a taken one with its PIN.
export default function Welcome({ state, onDone }) {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [step, setStep] = useState("name"); // "name" | "pin"
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async fn => {
    setBusy(true); setMsg("");
    try { await fn(); } catch (e) { setMsg(e.status === 0 ? "Can't reach the server. Check your connection." : e.message); }
    setBusy(false);
  };

  const submitName = e => {
    e.preventDefault();
    run(async () => {
      const n = name.trim();
      const r = await checkName(n);
      if (!r.exists) {
        // New username: this session's workouts are saved under it
        const u = await userApi({ action: "create", username: n, state });
        setSession({ username: u.username, token: u.token });
        return onDone(u, state);
      }
      if (!r.hasPin) return setMsg("That username is taken. Choose a different one.");
      setStep("pin");
    });
  };

  const submitPin = e => {
    e.preventDefault();
    run(async () => {
      const u = await userApi({ action: "login", username: name.trim(), pin });
      setSession({ username: u.username, token: u.token });
      onDone(u, u.state ? norm(u.state) : defaultState());
    });
  };

  return step === "name" ? (
    <form className="col-gap" onSubmit={submitName}>
      <p className="mute small">You're using the app as a guest: your workouts are deleted when you close the app. Choose a username to save them. No password needed.</p>
      <input type="text" autoCapitalize="none" autoComplete="username" maxLength={20} value={name} placeholder="Username (3–20 letters or numbers)" onChange={e => { setName(e.target.value.replace(/[^A-Za-z0-9_.-]/g, "")); setMsg(""); }} />
      {msg && <div className="err small">{msg}</div>}
      <button className="btn wide" disabled={busy || name.trim().length < 3}>{busy ? "Checking…" : "Save my data"}</button>
    </form>
  ) : (
    <form className="col-gap" onSubmit={submitPin}>
      <b>“{name.trim()}” is taken</b>
      <p className="mute small">If it’s your username, enter its 4-digit PIN. Its saved data replaces this session’s. If not, choose a different username.</p>
      <input type="password" inputMode="numeric" autoFocus maxLength={4} className="pin" value={pin} placeholder="••••" aria-label="PIN" onChange={e => { setPin(e.target.value.replace(/\D/g, "")); setMsg(""); }} />
      {msg && <div className="err small">{msg}</div>}
      <button className="btn wide" disabled={busy || pin.length !== 4}>{busy ? "Checking…" : "Sign in"}</button>
      <button type="button" className="link" onClick={() => { setStep("name"); setPin(""); setMsg(""); }}>← Choose a different username</button>
    </form>
  );
}

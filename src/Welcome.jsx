import { useState } from "react";
import { checkName, userApi, setSession, loadLocal, hasPlan, defaultState, norm } from "./store.js";

// First screen when a database is connected: pick a username, or enter the PIN of a taken one.
export default function Welcome({ onDone }) {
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
        // New username: start with whatever is already on this device, or the default plan
        const local = loadLocal();
        const state = hasPlan(local) ? local : defaultState();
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

  return (
    <div className="welcome">
      <h1>Gym Planner</h1>
      {step === "name" ? (
        <form className="card setbox" onSubmit={submitName}>
          <b className="big">Choose a username</b>
          <p className="mute small">No password needed. Your workouts are saved under this name. 3–20 letters or numbers.</p>
          <input type="text" autoFocus autoCapitalize="none" autoComplete="username" maxLength={20} value={name} placeholder="e.g. iron_mike" onChange={e => { setName(e.target.value.replace(/[^A-Za-z0-9_.-]/g, "")); setMsg(""); }} />
          {msg && <div className="err small">{msg}</div>}
          <button className="btn wide" disabled={busy || name.trim().length < 3}>{busy ? "Checking…" : "Continue"}</button>
        </form>
      ) : (
        <form className="card setbox" onSubmit={submitPin}>
          <b className="big">“{name.trim()}” is taken</b>
          <p className="mute small">If it’s your username, enter its 4-digit PIN. If not, go back and choose a different username.</p>
          <input type="password" inputMode="numeric" autoFocus maxLength={4} className="pin" value={pin} placeholder="••••" aria-label="PIN" onChange={e => { setPin(e.target.value.replace(/\D/g, "")); setMsg(""); }} />
          {msg && <div className="err small">{msg}</div>}
          <button className="btn wide" disabled={busy || pin.length !== 4}>{busy ? "Checking…" : "Sign in"}</button>
          <button type="button" className="link" onClick={() => { setStep("name"); setPin(""); setMsg(""); }}>← Choose a different username</button>
        </form>
      )}
    </div>
  );
}

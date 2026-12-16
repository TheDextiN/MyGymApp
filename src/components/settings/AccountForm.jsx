import { useState } from "react";
import { normalize, defaultData, setSession } from "../../lib/storage.js";
import { checkUsername, createUser, signInWithPin } from "../../lib/api.js";

// For guests: claim a free username (this session's data is saved under it),
// or sign in to a taken one with its 4-digit PIN (its saved data replaces this session's).
export default function AccountForm({ data, onSignedIn }) {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [step, setStep] = useState("name"); // "name" | "pin"
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const username = name.trim();

  const run = async fn => {
    setBusy(true); setMsg("");
    try { await fn(); } catch (e) { setMsg(e.status === 0 ? "Can't reach the server. Check your connection." : e.message); }
    setBusy(false);
  };

  const submitName = e => {
    e.preventDefault();
    run(async () => {
      const r = await checkUsername(username);
      if (!r.exists) {
        const account = await createUser(username, data);
        setSession({ username: account.username, token: account.token });
        return onSignedIn(account, data);
      }
      if (!r.hasPin) return setMsg("That username is taken. Choose a different one.");
      setStep("pin");
    });
  };

  const submitPin = e => {
    e.preventDefault();
    run(async () => {
      const account = await signInWithPin(username, pin);
      setSession({ username: account.username, token: account.token });
      onSignedIn(account, account.state ? normalize(account.state) : defaultData());
    });
  };

  const backToName = () => { setStep("name"); setPin(""); setMsg(""); };

  if (step === "pin") return (
    <form className="col-gap" onSubmit={submitPin}>
      <b>“{username}” is taken</b>
      <p className="mute small">If it’s your username, enter its 4-digit PIN. Its saved data replaces this session’s. If not, choose a different username.</p>
      <input type="password" inputMode="numeric" autoFocus maxLength={4} className="pin" value={pin} placeholder="••••" aria-label="PIN" onChange={e => { setPin(e.target.value.replace(/\D/g, "")); setMsg(""); }} />
      {msg && <div className="err small">{msg}</div>}
      <button className="btn wide" disabled={busy || pin.length !== 4}>{busy ? "Checking…" : "Sign in"}</button>
      <button type="button" className="link" onClick={backToName}>← Choose a different username</button>
    </form>
  );

  return (
    <form className="col-gap" onSubmit={submitName}>
      <p className="mute small">You're using the app as a guest: your workouts are deleted when you close the app. Choose a username to save them. No password needed.</p>
      <input type="text" autoCapitalize="none" autoComplete="username" maxLength={20} value={name} placeholder="Username (3–20 letters or numbers)" onChange={e => { setName(e.target.value.replace(/[^A-Za-z0-9_.-]/g, "")); setMsg(""); }} />
      {msg && <div className="err small">{msg}</div>}
      <button className="btn wide" disabled={busy || username.length < 3}>{busy ? "Checking…" : "Save my data"}</button>
    </form>
  );
}

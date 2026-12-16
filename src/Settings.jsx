import { useState } from "react";
import Welcome from "./Welcome.jsx";

// Account (username + PIN), global defaults (sets / reps / weight), rest timer and backups.
export default function Settings({ S, setS, remote, user, guest, onSignedIn, onSetPin, onSwitchUser, onApplyAll, onReset, onExport, onImport, onClose }) {
  const [pin, setPin] = useState("");
  const [pinMsg, setPinMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const savePin = async () => {
    setBusy(true); setPinMsg("");
    try { await onSetPin(pin); setPin(""); setPinMsg("PIN saved. Use it to sign in on other devices."); }
    catch (e) { setPinMsg(e.status === 0 ? "You're offline. Try again when connected." : e.message); }
    setBusy(false);
  };
  const d = S.defaults;
  const setDef = patch => setS(s => ({ ...s, defaults: { ...s.defaults, ...patch } }));
  const num = v => (v === "" ? "" : Number(v));

  return (
    <div className="sheet open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel short">
        <div className="row between"><b className="big">Settings</b><button className="link" onClick={onClose}>Done</button></div>
        <div className="scroll">
          {guest && (
            <section className="card setbox">
              <b>Username</b>
              <Welcome state={S} onDone={onSignedIn} />
            </section>
          )}
          {user && (
            <section className="card setbox">
              <div className="row between">
                <div><div className="mute small">Username</div><b className="big">{user.username}</b></div>
                <button className="pill" onClick={onSwitchUser}>Switch user</button>
              </div>
              <b>PIN</b>
              {user.hasPin ? (
                <div className="row gap">
                  <input type="password" disabled value="••••" aria-label="PIN" className="pin sm" />
                  <button className="btn" disabled>PIN set ✓</button>
                </div>
              ) : (
                <>
                  <p className="mute small">Set a 4-digit PIN to sign in on other devices. Without one, this username only works on this device. A PIN can't be changed once set.</p>
                  <div className="row gap">
                    <input type="password" inputMode="numeric" maxLength={4} className="pin sm" value={pin} placeholder="••••" aria-label="New PIN" onChange={e => { setPin(e.target.value.replace(/\D/g, "")); setPinMsg(""); }} />
                    <button className="btn" disabled={busy || pin.length !== 4} onClick={savePin}>{busy ? "Saving…" : "Set PIN"}</button>
                  </div>
                </>
              )}
              {pinMsg && <div className="small mute">{pinMsg}</div>}
            </section>
          )}

          <section className="card setbox">
            <b>Default for every exercise</b>
            <p className="mute small">New exercises start with these. Exercises without their own weight use this weight.</p>
            <div className="grid3">
              <label>Sets<input type="number" inputMode="numeric" min="1" value={d.sets} onChange={e => setDef({ sets: num(e.target.value) })} /></label>
              <label>Reps<input type="number" inputMode="numeric" min="1" value={d.reps} onChange={e => setDef({ reps: num(e.target.value) })} /></label>
              <label>Weight (kg)<input type="number" inputMode="decimal" min="0" step="0.5" value={d.w} placeholder="–" onChange={e => setDef({ w: e.target.value })} /></label>
            </div>
            <button className="btn wide" onClick={onApplyAll}>Apply to all exercises in my plan</button>
          </section>

          <section className="card setbox">
            <b>Weekly goal</b>
            <div className="row between">
              <span className="mute small">Training days per week to keep your 🔥 streak</span>
              <div className="row gap">
                <button className="pill" disabled={S.goal <= 1} onClick={() => setS(s => ({ ...s, goal: Math.max(1, s.goal - 1) }))}>−</button>
                <b>{S.goal}</b>
                <button className="pill" disabled={S.goal >= 7} onClick={() => setS(s => ({ ...s, goal: Math.min(7, s.goal + 1) }))}>+</button>
              </div>
            </div>
          </section>

          <section className="card setbox">
            <b>Rest timer</b>
            <div className="row between">
              <span className="mute small">Time between sets</span>
              <div className="row gap">
                <button className="pill" onClick={() => setS(s => ({ ...s, rest: Math.max(15, s.rest - 15) }))}>−15s</button>
                <b>{Math.floor(S.rest / 60)}:{String(S.rest % 60).padStart(2, "0")}</b>
                <button className="pill" onClick={() => setS(s => ({ ...s, rest: s.rest + 15 }))}>+15s</button>
              </div>
            </div>
          </section>

          <section className="card setbox">
            <b>Data</b>
            <div className="mute small">{remote ? "Synced to your account" : guest ? "Guest: deleted when you close the app" : "Saved on this device only"}</div>
            <div className="row gap wrap">
              <button className="pill" onClick={onExport}>Export backup</button>
              <label className="pill">Import backup<input type="file" accept="application/json" hidden onChange={onImport} /></label>
              <button className="pill" onClick={onReset}>Reset to default plan</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

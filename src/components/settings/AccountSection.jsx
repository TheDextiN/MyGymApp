import { useState } from "react";
import AccountForm from "./AccountForm.jsx";

// Settings → username. Guests choose one; signed-in users see it, can set a PIN once, or switch user.
export default function AccountSection({ data, account }) {
  const { mode, user, signedIn, setPin, switchUser } = account;
  const [pin, setPinInput] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (mode === "guest") return (
    <section className="card setbox">
      <b>Username</b>
      <AccountForm data={data} onSignedIn={signedIn} />
    </section>
  );
  if (mode !== "user") return null;

  const savePin = async () => {
    setBusy(true); setMsg("");
    try { await setPin(pin); setPinInput(""); setMsg("PIN saved. Use it to sign in on other devices."); }
    catch (e) { setMsg(e.status === 0 ? "You're offline. Try again when connected." : e.message); }
    setBusy(false);
  };

  return (
    <section className="card setbox">
      <div className="row between">
        <div><div className="mute small">Username</div><b className="big">{user.username}</b></div>
        <button className="pill" onClick={switchUser}>Switch user</button>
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
            <input type="password" inputMode="numeric" maxLength={4} className="pin sm" value={pin} placeholder="••••" aria-label="New PIN" onChange={e => { setPinInput(e.target.value.replace(/\D/g, "")); setMsg(""); }} />
            <button className="btn" disabled={busy || pin.length !== 4} onClick={savePin}>{busy ? "Saving…" : "Set PIN"}</button>
          </div>
        </>
      )}
      {msg && <div className="small mute">{msg}</div>}
    </section>
  );
}

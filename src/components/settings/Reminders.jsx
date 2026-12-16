import { useEffect, useState } from "react";
import { reminderInfo, subscribeReminders, unsubscribeReminders, testReminder } from "../../lib/api.js";

// Settings → training-day reminder: "It's Chest Day 💪" notifications on training days, at a chosen time.
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const b64ToBytes = s => Uint8Array.from(atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const hourLabel = h => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

async function registration() {
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) throw new Error("Reminders only work in the installed or deployed app, not in local development.");
  return navigator.serviceWorker.ready;
}

export default function Reminders({ user }) {
  const [info, setInfo] = useState(null); // { ready, publicKey, hour }
  const [on, setOn] = useState(false);
  const [hour, setHour] = useState(18);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !supported()) return;
    reminderInfo().then(i => { setInfo(i); setHour(i.hour ?? 18); }).catch(() => setInfo({ ready: false }));
    navigator.serviceWorker.getRegistration().then(r => r?.pushManager.getSubscription()).then(s => setOn(!!s)).catch(() => {});
  }, [user]);

  const run = async fn => {
    setBusy(true); setMsg("");
    try { await fn(); } catch (e) { setMsg(e.status === 0 ? "You're offline. Try again when connected." : e.message); }
    setBusy(false);
  };
  const subscribe = h => run(async () => {
    if (Notification.permission === "denied") throw new Error("Notifications are blocked for this site. Allow them in your browser or phone settings, then try again.");
    if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications weren't allowed.");
    const reg = await registration();
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(info.publicKey) }));
    await subscribeReminders(sub.toJSON(), h, Intl.DateTimeFormat().resolvedOptions().timeZone);
    setOn(true);
    setMsg(`You'll get a reminder around ${hourLabel(h)} on days with a workout planned, unless you've already trained.`);
  });
  const unsubscribe = () => run(async () => {
    const sub = await (await registration()).pushManager.getSubscription();
    if (sub) { await unsubscribeReminders(sub.endpoint); await sub.unsubscribe(); }
    setOn(false);
  });
  const test = () => run(async () => {
    const r = await testReminder();
    setMsg(r.sent ? "Test sent. It should arrive in a few seconds." : "Couldn't deliver the test. Turn reminders off and on again.");
  });

  let note = null;
  if (!supported()) note = isIOS() && !standalone() ? "On iPhone, add the app to your Home Screen first (Share → Add to Home Screen), then open it from there." : "This browser doesn't support notifications.";
  else if (!user) note = "Choose a username above to turn on reminders.";
  else if (info && !info.ready) note = "Reminders aren't set up on the server yet.";

  return (
    <section className="card setbox">
      <b>Training-day reminder</b>
      {note ? <p className="mute small">{note}</p> : (
        <>
          <div className="row between">
            <span className="mute small">Notify me at</span>
            <select value={hour} disabled={busy || !info} onChange={e => { const h = Number(e.target.value); setHour(h); if (on) subscribe(h); }}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
            </select>
          </div>
          <div className="row gap">
            <button className={"btn" + (on ? " off" : "")} disabled={busy || !info} onClick={() => (on ? unsubscribe() : subscribe(hour))}>{busy ? "…" : on ? "Turn off" : "Turn on reminders"}</button>
            {on && <button className="pill" disabled={busy} onClick={test}>Send test</button>}
          </div>
        </>
      )}
      {msg && <div className="small mute">{msg}</div>}
    </section>
  );
}

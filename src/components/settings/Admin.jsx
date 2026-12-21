import { useEffect, useState } from "react";
import * as api from "../../lib/api.js";
import { normalize } from "../../lib/storage.js";
import { workoutDays } from "../../lib/stats.js";

const DAY = 24 * 60 * 60 * 1000;
const ago = t => {
  if (!t) return "never";
  const days = Math.floor((Date.now() - new Date(t)) / DAY);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : days < 30 ? `${days} days ago` : new Date(t).toLocaleDateString();
};
const formatSet = s => (Number(s.w) ? `${s.w}×${s.r || "–"}` : `${s.r || "–"} reps`);

// What an admin can do to another account: [action, button label, confirm question, shown when]
const ACTIONS = [
  ["unlock", "Unlock PIN", u => `Clear the wrong-PIN lock on “${u.username}”?`, u => u.locked],
  ["resetPin", "Reset PIN", u => `Remove the PIN of “${u.username}”? They can set a new one on a device that's still signed in. Until then they can't sign in on new devices.`, u => u.hasPin],
  ["signOutAll", "Sign out everywhere", u => `Sign “${u.username}” out on all ${u.devices} devices? Without a PIN they can't get back in.`, u => u.devices > 0],
];

// One account: its details, recent workouts and admin actions.
function UserDetail({ name, nameOf, onBack, onChanged }) {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api.adminUser(name).then(setInfo).catch(e => setError(e.message));
  useEffect(() => { load(); }, [name]);

  const run = async (action, question) => {
    if (!confirm(question)) return;
    setBusy(true); setError("");
    try { await api.adminAction(action, name); await load(); onChanged(); }
    catch (e) { setError(e.message); }
    setBusy(false);
  };
  const remove = async () => {
    const typed = prompt(`This deletes “${name}” and ALL their workouts for good. Type the username to confirm:`);
    if (typed == null) return;
    if (typed.trim().toLowerCase() !== name.toLowerCase()) return alert("The username didn't match. Nothing was deleted.");
    setBusy(true);
    try { await api.adminAction("delete", name); onChanged(); onBack(); }
    catch (e) { setError(e.message); setBusy(false); }
  };

  const u = info?.user;
  const days = info?.state ? workoutDays(normalize(info.state)).slice(0, 15) : [];
  return (
    <>
      <button className="link left" onClick={onBack}>‹ All users</button>
      {error && <p className="err small">{error}</p>}
      {!u ? !error && <p className="empty">Loading…</p> : (
        <div className="scroll col-gap">
          <div>
            <b className="big">{u.username}</b>{u.admin && <span className="badge">admin</span>}
            <div className="mute small">Joined {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "–"} · last saved {ago(u.updatedAt)}</div>
          </div>
          <div className="tiles">
            <div className="tile"><small>Workouts</small><b>{u.workouts}</b></div>
            <div className="tile"><small>Sets logged</small><b>{u.sets}</b></div>
            <div className="tile"><small>Last workout</small><b className="sm">{ago(u.lastWorkout)}</b></div>
            <div className="tile"><small>Devices</small><b>{u.devices}</b></div>
          </div>
          <div className="mute small">
            PIN: {u.hasPin ? "set" : "none"}{u.locked ? " · 🔒 locked (too many wrong PINs)" : ""} · Reminders: {u.reminders ? `on (${u.reminders} device${u.reminders === 1 ? "" : "s"})` : "off"}
          </div>
          {!u.admin && (
            <div className="row gap wrap">
              {ACTIONS.filter(([, , , show]) => show(u)).map(([action, label, question]) => (
                <button key={action} className="pill" disabled={busy} onClick={() => run(action, question(u))}>{label}</button>
              ))}
              <button className="pill danger" disabled={busy} onClick={remove}>Delete account</button>
            </div>
          )}

          <b>Recent workouts</b>
          {!days.length && <p className="mute small">No workouts yet.</p>}
          {days.map(day => (
            <div key={day.key} className="hist-row">
              <b>{day.date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</b>
              {day.exercises.map(([key, sets]) => (
                <div key={key} className="mute small">{nameOf(key)}: {sets.filter(s => s.d).map(formatSet).join(", ")}</div>
              ))}
              {!day.exercises.length && <div className="mute small">{day.ticked} exercises ticked off, no sets logged</div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// Admin sheet: every account with usage numbers; tap one for details and actions.
export default function Admin({ nameOf, onClose }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);

  const load = () => api.adminUsers().then(r => setList(r.users)).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const recent = days => (list || []).filter(u => u.updatedAt && Date.now() - new Date(u.updatedAt) < days * DAY).length;
  const shown = (list || []).filter(u => u.username.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="sheet open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel">
        <div className="row between"><b className="big">🛡️ Admin</b><button className="link" onClick={onClose}>Close</button></div>
        {open ? <UserDetail name={open} nameOf={nameOf} onBack={() => setOpen(null)} onChanged={load} /> : (
          <>
            {error && <p className="err small">{error}</p>}
            {list && (
              <div className="tiles four">
                <div className="tile"><small>Users</small><b>{list.length}</b></div>
                <div className="tile"><small>Active 7 days</small><b>{recent(7)}</b></div>
                <div className="tile"><small>With PIN</small><b>{list.filter(u => u.hasPin).length}</b></div>
                <div className="tile"><small>Reminders on</small><b>{list.filter(u => u.reminders).length}</b></div>
              </div>
            )}
            <input type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search usernames" />
            <div className="scroll">
              {!list && !error && <p className="empty">Loading…</p>}
              {list && !shown.length && <p className="empty">No users found</p>}
              {shown.map(u => (
                <button key={u.username} className="card admin-row plain" onClick={() => setOpen(u.username)}>
                  <span className="grow">
                    <b>{u.username}</b>{u.admin && <span className="badge">admin</span>}{u.locked && " 🔒"}
                    <span className="mute small block">
                      {u.workouts} workouts · last {ago(u.lastWorkout)} · {u.hasPin ? "PIN" : "no PIN"} · {u.devices} device{u.devices === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="caret">›</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

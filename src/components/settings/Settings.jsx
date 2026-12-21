import { useState } from "react";
import AccountSection from "./AccountSection.jsx";
import Admin from "./Admin.jsx";
import Reminders from "./Reminders.jsx";
import { normalize } from "../../lib/storage.js";
import { applyDefaultsToAll, resetPlan } from "../../lib/plan.js";

const STORAGE_LABEL = { user: "Synced to your account", guest: "Guest: deleted when you close the app", local: "Saved on this device only" };
const minutes = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// Small − value + control
function Stepper({ value, onMinus, onPlus, minusLabel = "−", plusLabel = "+", min, max, format = v => v }) {
  return (
    <div className="row gap">
      <button className="pill" disabled={min !== undefined && value <= min} onClick={onMinus}>{minusLabel}</button>
      <b>{format(value)}</b>
      <button className="pill" disabled={max !== undefined && value >= max} onClick={onPlus}>{plusLabel}</button>
    </div>
  );
}

// Settings sheet: account, exercise defaults, reminders, weekly goal, rest timer, and backups.
export default function Settings({ data, setData, account, nameOf, onClose }) {
  const [adminOpen, setAdminOpen] = useState(false);
  const update = patch => setData(d => ({ ...d, ...patch }));
  const setDefault = patch => setData(d => ({ ...d, defaults: { ...d.defaults, ...patch } }));
  const asNumber = v => (v === "" ? "" : Number(v));
  const d = data.defaults;

  const applyToAll = () => {
    if (confirm(`Set every exercise in your weekly plan to ${d.sets} × ${d.reps}${d.w ? ` @ ${d.w} kg` : ""}? Each exercise's own weight is replaced.`)) setData(applyDefaultsToAll);
  };
  const reset = () => {
    if (confirm("Replace all days with the default weekly plan? Your completed history is kept.")) setData(resetPlan);
  };
  const exportBackup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    a.download = "gym-backup.json";
    a.click();
  };
  const importBackup = e => {
    const file = e.target.files[0];
    if (file) file.text().then(t => setData(normalize(JSON.parse(t)))).catch(() => alert("That file isn’t a valid backup."));
  };

  return (
    <div className="sheet open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel short">
        <div className="row between"><b className="big">Settings</b><button className="link" onClick={onClose}>Done</button></div>
        <div className="scroll">
          <AccountSection data={data} account={account} />

          {account.user?.admin && (
            <section className="card setbox">
              <div className="row between">
                <div><b>🛡️ Admin</b><div className="mute small">All accounts, their workouts, PINs and devices</div></div>
                <button className="btn" onClick={() => setAdminOpen(true)}>Open</button>
              </div>
            </section>
          )}

          <section className="card setbox">
            <b>Default for every exercise</b>
            <p className="mute small">New exercises start with these. Exercises without their own weight use this weight.</p>
            <div className="grid3">
              <label>Sets<input type="number" inputMode="numeric" min="1" value={d.sets} onChange={e => setDefault({ sets: asNumber(e.target.value) })} /></label>
              <label>Reps<input type="number" inputMode="numeric" min="1" value={d.reps} onChange={e => setDefault({ reps: asNumber(e.target.value) })} /></label>
              <label>Weight (kg)<input type="number" inputMode="decimal" min="0" step="0.5" value={d.w} placeholder="–" onChange={e => setDefault({ w: e.target.value })} /></label>
            </div>
            <button className="btn wide" onClick={applyToAll}>Apply to all exercises in my plan</button>
          </section>

          {account.mode !== "local" && <Reminders user={account.user} />}

          <section className="card setbox">
            <b>Weekly goal</b>
            <div className="row between">
              <span className="mute small">Training days per week to keep your 🔥 streak</span>
              <Stepper value={data.goal} min={1} max={7} onMinus={() => update({ goal: Math.max(1, data.goal - 1) })} onPlus={() => update({ goal: Math.min(7, data.goal + 1) })} />
            </div>
          </section>

          <section className="card setbox">
            <b>Rest timer</b>
            <div className="row between">
              <span className="mute small">Time between sets</span>
              <Stepper value={data.rest} format={minutes} minusLabel="−15s" plusLabel="+15s" onMinus={() => update({ rest: Math.max(15, data.rest - 15) })} onPlus={() => update({ rest: data.rest + 15 })} />
            </div>
          </section>

          <section className="card setbox">
            <b>Data</b>
            <div className="mute small">{STORAGE_LABEL[account.mode]}</div>
            <div className="row gap wrap">
              <button className="pill" onClick={exportBackup}>Export backup</button>
              <label className="pill">Import backup<input type="file" accept="application/json" hidden onChange={importBackup} /></label>
              <button className="pill" onClick={reset}>Reset to default plan</button>
            </div>
          </section>
        </div>
      </div>
      {adminOpen && <Admin nameOf={nameOf} onClose={() => setAdminOpen(false)} />}
    </div>
  );
}

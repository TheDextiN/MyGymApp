import { useEffect, useState } from "react";
import { workoutDays } from "../lib/stats.js";
import { setSets, removeLog } from "../lib/plan.js";
import { sessionsOn, length, updateSession, removeSession, formatDuration } from "../lib/gym.js";

const formatSet = s => (Number(s.w) ? `${s.w}×${s.r || "–"}` : `${s.r || "–"} reps`);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const monthOf = d => d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
const timeOf = ms => new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const hhmm = ms => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
// A "HH:MM" time on the same calendar day as `base` (ms)
const atTime = (base, value) => { const [h, m] = value.split(":").map(Number); const d = new Date(base); d.setHours(h, m, 0, 0); return d.getTime(); };

// One gym-timer session. In edit mode the start and end times can be changed, or the session deleted.
function Session({ x, editing, onChange, onDelete }) {
  if (!editing) return (
    <div className="hist-ex small">
      <span>⏱ {timeOf(x.s)} – {x.e == null ? "now" : timeOf(x.e)} · <b>{formatDuration(length(x))}</b></span>
    </div>
  );
  const setEnd = v => { let e = atTime(x.s, v); if (e < x.s) e += 24 * 60 * 60 * 1000; onChange({ e }); }; // past midnight
  return (
    <div className="hist-ex edit row gap wrap">
      <span>⏱</span>
      <input type="time" value={hhmm(x.s)} aria-label="Session start" onChange={e => e.target.value && onChange({ s: atTime(x.s, e.target.value) })} />
      <span>–</span>
      {x.e == null ? <span className="mute small">running</span>
        : <input type="time" value={hhmm(x.e)} aria-label="Session end" onChange={e => e.target.value && setEnd(e.target.value)} />}
      <button className="x" aria-label="Delete session" onClick={onDelete}>✕</button>
    </div>
  );
}

// One exercise on one day. In edit mode every finished set can be changed or deleted.
function LoggedExercise({ name, sets, editing, onChange, onDelete, onProgress }) {
  const done = sets.map((s, i) => [s, i]).filter(([s]) => s.d);
  const update = (i, patch) => onChange(sets.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const remove = i => onChange(sets.filter((_, j) => j !== i));
  const add = () => { const last = done.at(-1)?.[0] || {}; onChange([...sets, { w: last.w ?? "", r: last.r ?? "", d: true }]); };

  if (!editing) return (
    <button className="hist-ex plain" onClick={onProgress}>
      <span className="nm">{name}</span>
      <span className="mute small">{done.map(([s]) => formatSet(s)).join(", ")} <span className="caret">📊</span></span>
    </button>
  );
  return (
    <div className="hist-ex edit">
      <div className="row between"><b className="nm">{name}</b><button className="link small err" onClick={onDelete}>Delete</button></div>
      {done.map(([s, i], n) => (
        <div key={i} className="set">
          <span className="n">{n + 1}</span>
          <input type="number" inputMode="decimal" min="0" step="0.5" value={s.w ?? ""} placeholder="kg" aria-label={`${name} set ${n + 1} weight`} onChange={e => update(i, { w: e.target.value })} />
          <input type="number" inputMode="numeric" min="0" value={s.r ?? ""} placeholder="reps" aria-label={`${name} set ${n + 1} reps`} onChange={e => update(i, { r: e.target.value })} />
          <button className="x" aria-label={`Delete set ${n + 1}`} onClick={() => remove(i)}>✕</button>
        </div>
      ))}
      <button className="link small" onClick={add}>+ Add set</button>
    </div>
  );
}

// Bottom sheet: every past workout, newest first. Open a day to see it; Edit to fix a set.
export default function History({ data, setData, nameOf, focusKey, onProgress, onClose }) {
  const days = workoutDays(data);
  const [openKey, setOpenKey] = useState(focusKey ?? days[0]?.key ?? null);
  const [editKey, setEditKey] = useState(null);

  useEffect(() => { if (focusKey) document.getElementById("day-" + focusKey)?.scrollIntoView({ block: "center" }); }, [focusKey]);

  const change = (key, exerciseKey, sets) =>
    setData(d => (sets.some(s => s.d) ? setSets(d, key, exerciseKey, sets) : removeLog(d, key, exerciseKey)));
  const remove = (key, exerciseKey, name) => { if (confirm(`Delete ${name} from this day?`)) setData(d => removeLog(d, key, exerciseKey)); };

  let month = null;
  return (
    <div className="sheet open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel">
        <div className="row between"><b className="big">Workout history</b><button className="link" onClick={onClose}>Close</button></div>
        <div className="scroll">
          {!days.length && <p className="empty">No workouts yet. Finished sets show up here.</p>}
          {days.map(day => {
            const open = openKey === day.key, editing = editKey === day.key;
            const heading = monthOf(day.date) !== month && (month = monthOf(day.date));
            const count = Math.max(day.exercises.length, day.ticked);
            const sessions = open ? sessionsOn(data, day.key) : [];
            return (
              <div key={day.key}>
                {heading && <h3 className="month-h mute small">{heading}</h3>}
                <div id={"day-" + day.key} className={"card hist-day" + (open ? " open" : "")}>
                  <button className="hist-head plain" onClick={() => { setOpenKey(open ? null : day.key); setEditKey(null); }} aria-expanded={open}>
                    <span>
                      <b>{day.date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}</b>
                      <span className="mute small">{count ? ` · ${plural(count, "exercise")}` : ""}{day.sets ? ` · ${plural(day.sets, "set")}` : ""}{day.volume ? ` · ${Math.round(day.volume).toLocaleString()} kg` : ""}{day.time ? ` · ⏱ ${formatDuration(day.time)}` : ""}</span>
                    </span>
                    <span className="caret">{open ? "▴" : "▾"}</span>
                  </button>
                  {open && (
                    <div className="hist-body">
                      {sessions.map(x => (
                        <Session key={x.s} x={x} editing={editing}
                          onChange={patch => setData(d => updateSession(d, x.s, patch))}
                          onDelete={() => confirm("Delete this gym session?") && setData(d => removeSession(d, x.s))} />
                      ))}
                      {day.exercises.map(([key, sets]) => (
                        <LoggedExercise key={key} name={nameOf(key)} sets={sets} editing={editing}
                          onChange={next => change(day.key, key, next)}
                          onDelete={() => remove(day.key, key, nameOf(key))}
                          onProgress={() => onProgress(key)} />
                      ))}
                      {!day.exercises.length && day.ticked > 0 && <p className="mute small">{plural(day.ticked, "exercise")} ticked off, no sets logged.</p>}
                      {(day.exercises.length > 0 || sessions.length > 0) && (
                        <button className="link small" onClick={() => setEditKey(editing ? null : day.key)}>{editing ? "Done editing" : "✏️ Edit this workout"}</button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

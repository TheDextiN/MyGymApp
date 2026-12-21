import { useEffect, useState } from "react";
import { workoutDays } from "../lib/stats.js";
import { setSets, removeLog } from "../lib/plan.js";

const formatSet = s => (Number(s.w) ? `${s.w}×${s.r || "–"}` : `${s.r || "–"} reps`);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const monthOf = d => d.toLocaleDateString(undefined, { month: "long", year: "numeric" });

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
            return (
              <div key={day.key}>
                {heading && <h3 className="month-h mute small">{heading}</h3>}
                <div id={"day-" + day.key} className={"card hist-day" + (open ? " open" : "")}>
                  <button className="hist-head plain" onClick={() => { setOpenKey(open ? null : day.key); setEditKey(null); }} aria-expanded={open}>
                    <span>
                      <b>{day.date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}</b>
                      <span className="mute small"> · {plural(count, "exercise")}{day.sets ? ` · ${plural(day.sets, "set")}` : ""}{day.volume ? ` · ${Math.round(day.volume).toLocaleString()} kg` : ""}</span>
                    </span>
                    <span className="caret">{open ? "▴" : "▾"}</span>
                  </button>
                  {open && (
                    <div className="hist-body">
                      {day.exercises.map(([key, sets]) => (
                        <LoggedExercise key={key} name={nameOf(key)} sets={sets} editing={editing}
                          onChange={next => change(day.key, key, next)}
                          onDelete={() => remove(day.key, key, nameOf(key))}
                          onProgress={() => onProgress(key)} />
                      ))}
                      {!day.exercises.length && <p className="mute small">{plural(day.ticked, "exercise")} ticked off, no sets logged.</p>}
                      {day.exercises.length > 0 && (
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

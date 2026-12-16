import { useState } from "react";
import confetti from "canvas-confetti";
import { keyOfWeekday } from "../lib/dates.js";
import { setDone, setSets, removeExercise } from "../lib/plan.js";
import { lastSession, nextWeight } from "../lib/stats.js";
import Demo from "./Demo.jsx";
import SetLogger from "./SetLogger.jsx";

const celebrate = () => confetti({ particleCount: 140, spread: 80, origin: { y: 0.7 } });

// The selected day's exercises. Tap a name to log sets; finishing every set ticks the exercise off.
export default function ExerciseList({ data, setData, day, byKey, onDemo, onSetDone }) {
  const [openId, setOpenId] = useState(null);
  const exercises = data.plan[day] || [];
  const key = keyOfWeekday(day);
  const doneIds = data.done[key] || [];
  const dayLogs = data.logs[key] || {};

  // Always update from the latest data (d => ...): a finished set and the tick-off happen back to back
  const toggle = (id, force) => {
    const turningOn = (force ?? !doneIds.includes(id)) && !doneIds.includes(id);
    if (turningOn && exercises.every(x => x.uid === id || doneIds.includes(x.uid))) celebrate();
    setData(d => setDone(d, key, id, force));
  };

  const finishedSet = (entry, allDone) => {
    if (allDone) { toggle(entry.uid, true); setOpenId(null); }
    onSetDone();
  };

  // "3 × 10 @ 60 kg · Chest", or progress once sets are logged
  const summary = entry => {
    const sets = dayLogs[entry.key] || [], finished = sets.filter(s => s.d);
    if (!finished.length) {
      const w = entry.w ?? data.defaults.w, up = nextWeight(data.logs, entry.key, key, entry);
      return `${entry.sets} × ${entry.reps}` + (w ? ` @ ${w} kg` : "") + ` · ${entry.group}` + (up ? ` · 📈 ${up.to} kg` : "");
    }
    const top = Math.max(0, ...finished.map(s => Number(s.w) || 0));
    return `${finished.length}/${sets.length} sets` + (top ? ` · top ${top} kg` : "") + ` · ${entry.group}`;
  };

  if (!exercises.length) return <div className="list"><div className="empty">Tap “Add exercises” to plan this day.</div></div>;

  return (
    <div className="list">
      {exercises.map(entry => {
        const done = doneIds.includes(entry.uid), info = byKey.get(entry.key), open = openId === entry.uid;
        return (
          <div key={entry.uid} className={"card exwrap" + (done ? " done" : "") + (open ? " open" : "")}>
            <div className="ex">
              <button className="chk" aria-label="Toggle complete" onClick={() => toggle(entry.uid)}>{done ? "✓" : ""}</button>
              {info?.c > 0 && <button className="plain" onClick={() => onDemo(entry.key)}><Demo ex={info} /></button>}
              <button className="info" onClick={() => setOpenId(open ? null : entry.uid)} aria-expanded={open}>
                <div className="nm">{entry.name}</div>
                <div className="mute small">{summary(entry)} <span className="caret">{open ? "▴" : "▾ Log sets"}</span></div>
              </button>
              <button className="x" aria-label="Remove" onClick={() => setData(d => removeExercise(d, day, entry.uid))}>✕</button>
            </div>
            {open && (
              <SetLogger
                entry={entry}
                sets={dayLogs[entry.key] || []}
                last={lastSession(data.logs, entry.key, key)}
                suggestion={nextWeight(data.logs, entry.key, key, entry)}
                defaultWeight={data.defaults.w}
                onChange={sets => setData(d => setSets(d, key, entry.key, sets))}
                onSetDone={allDone => finishedSet(entry, allDone)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

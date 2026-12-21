import { useState } from "react";
import { exerciseHistory, personalRecords } from "../lib/stats.js";

const kg = n => `${Math.round(n * 10) / 10} kg`;
const shortDate = d => d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
const formatSet = s => (Number(s.w) ? `${s.w}×${s.r || "–"}` : `${s.r || "–"} reps`);

// What the chart can show. Bodyweight exercises (never a weight) only get reps.
const METRICS = {
  top: { label: "Top weight", value: s => s.top, fmt: kg },
  e1rm: { label: "Est. 1RM", value: s => s.e1rm, fmt: kg },
  volume: { label: "Volume", value: s => s.volume, fmt: kg },
  reps: { label: "Best reps", value: s => s.reps, fmt: n => `${n} reps` },
};

// One line over time, with a tap/hover readout for the nearest session.
function Chart({ sessions, metric }) {
  const [hover, setHover] = useState(null);
  const W = 320, H = 160, L = 34, R = 10, T = 12, B = 22;
  const values = sessions.map(metric.value);
  const max = Math.max(...values), min = Math.min(...values);
  const lo = Math.max(0, min - (max - min || max || 1) * 0.15), hi = max + (max - min || max || 1) * 0.15;
  const t0 = sessions[0].date.getTime(), t1 = sessions.at(-1).date.getTime();
  const x = s => (t1 === t0 ? (L + W - R) / 2 : L + ((s.date.getTime() - t0) / (t1 - t0)) * (W - L - R));
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const pts = sessions.map((s, i) => [x(s), y(values[i])]);
  const ticks = [lo, (lo + hi) / 2, hi];

  const pick = e => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    pts.forEach(([cx], i) => { if (Math.abs(cx - px) < Math.abs(pts[best][0] - px)) best = i; });
    setHover(best);
  };
  const h = hover != null && sessions[hover];

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHover(null)}
        role="img" aria-label={`${metric.label} per session, from ${metric.fmt(values[0])} to ${metric.fmt(values.at(-1))}`}>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" />
            <text x={L - 5} y={y(v) + 3} className="axis" textAnchor="end">{Math.round(v)}</text>
          </g>
        ))}
        <text x={L} y={H - 6} className="axis">{shortDate(sessions[0].date)}</text>
        {sessions.length > 1 && <text x={W - R} y={H - 6} className="axis" textAnchor="end">{shortDate(sessions.at(-1).date)}</text>}
        {h && <line x1={pts[hover][0]} x2={pts[hover][0]} y1={T} y2={H - B} className="cross" />}
        <polyline points={pts.map(p => p.join(",")).join(" ")} className="line" />
        {pts.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={i === hover ? 5 : 4} className="dot" />)}
      </svg>
      <div className="tip small">
        {h ? <><b>{metric.fmt(values[hover])}</b> · {h.date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })} · {h.sets.map(formatSet).join(", ")}</>
           : <span className="mute">Tap the chart to see a session</span>}
      </div>
    </div>
  );
}

// Bottom sheet: an exercise's records, a chart over time and every session.
export default function ExerciseProgress({ name, exerciseKey, logs, onClose }) {
  const sessions = exerciseHistory(logs, exerciseKey);
  const rec = personalRecords(sessions);
  const weighted = rec.weight > 0;
  const options = weighted ? ["top", "e1rm", "volume"] : ["reps"];
  const [pick, setPick] = useState(options[0]);
  const metric = METRICS[options.includes(pick) ? pick : options[0]];

  // Sessions that set a new best (est. 1RM, or reps for bodyweight), not counting the first one
  const prs = new Set();
  let best = 0;
  sessions.forEach((s, i) => { const v = weighted ? s.e1rm : s.reps; if (i && v > best) prs.add(s.key); best = Math.max(best, v); });

  return (
    <div className="sheet open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel">
        <div className="row between gap"><b className="big nm">{name}</b><button className="link" onClick={onClose}>Close</button></div>
        {!sessions.length ? (
          <p className="empty">No finished sets yet. Log a workout and your progress shows up here.</p>
        ) : (
          <div className="scroll col-gap">
            <div className="tiles">
              {weighted ? <>
                <div className="tile"><small>Heaviest</small><b>{kg(rec.weight)}</b></div>
                <div className="tile"><small>Est. 1RM</small><b>{kg(rec.e1rm)}</b></div>
                <div className="tile"><small>Best volume</small><b>{kg(rec.volume)}</b></div>
              </> : <div className="tile"><small>Most reps</small><b>{rec.reps}</b></div>}
              <div className="tile"><small>Sessions</small><b>{rec.sessions}</b></div>
            </div>
            {options.length > 1 && (
              <div className="chips">{options.map(k => <button key={k} className={"chip" + (k === pick ? " on" : "")} onClick={() => setPick(k)}>{METRICS[k].label}</button>)}</div>
            )}
            <Chart sessions={sessions} metric={metric} />
            <p className="mute small">Est. 1RM is the weight you could likely lift once, worked out from your best set (Epley formula).</p>
            <div>
              {[...sessions].reverse().map(s => (
                <div key={s.key} className="hist-row">
                  <div className="row between">
                    <b>{s.date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</b>
                    {prs.has(s.key) && <span className="pr">🏆 PR</span>}
                  </div>
                  <div className="mute small">{s.sets.map(formatSet).join(", ")}{weighted ? ` · est. 1RM ${kg(s.e1rm)}` : ""}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

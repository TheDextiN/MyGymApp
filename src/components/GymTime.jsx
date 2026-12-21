import { DAY_SHORT, todayIndex, parseDateKey } from "../lib/dates.js";
import { running, gymStats, formatDuration } from "../lib/gym.js";
import { useNow } from "./GymTimer.jsx";

const BAR_H = 100, LABEL_H = 18; // px: bar area and day label (must match .tbar in styles.css)

// Compact label above a bar: "45m", "1h05"
const short = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m}m`; };

// "Gym time" card: this week per day, average visit vs last week, longest day.
export default function GymTime({ data }) {
  const now = useNow(!!running(data), 30000);
  const st = gymStats(data, now);
  if (!st.days) return null;

  const top = Math.max(...st.week, st.weekAvg, 1);
  const change = st.weekAvg && st.lastWeekAvg ? st.weekAvg - st.lastWeekAvg : null;
  const bestDate = st.best.key && parseDateKey(st.best.key);

  return (
    <section className="card pad">
      <div className="row between"><b>⏱ Gym time</b><span className="mute small">this week {formatDuration(st.weekTotal)}</span></div>
      <div className="tiles three">
        <div className="tile">
          <small>Avg visit</small><b>{st.weekAvg ? formatDuration(st.weekAvg) : "–"}</b>
          {change != null && Math.abs(change) >= 60000 && (
            <span className={"small " + (change > 0 ? "up-t" : "down-t")}>{change > 0 ? "▲" : "▼"} {formatDuration(Math.abs(change))} vs last week</span>
          )}
        </div>
        <div className="tile"><small>Today</small><b>{st.today ? formatDuration(st.today) : "–"}</b></div>
        <div className="tile">
          <small>Longest day</small><b>{formatDuration(st.best.ms)}</b>
          {bestDate && <span className="small mute">{bestDate.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>}
        </div>
      </div>
      <div className="tbars" role="img" aria-label={`Gym time this week: ${DAY_SHORT.map((d, i) => `${d} ${st.week[i] ? formatDuration(st.week[i]) : "none"}`).join(", ")}`}>
        {st.weekAvg > 0 && <div className="avgline" style={{ bottom: LABEL_H + (st.weekAvg / top) * BAR_H }}><span>avg</span></div>}
        {DAY_SHORT.map((name, i) => (
          <div key={name} className={"tbar" + (i === todayIndex ? " today" : "")} title={`${name}: ${st.week[i] ? formatDuration(st.week[i]) : "no gym"}`}>
            <span className="v">{st.week[i] ? short(st.week[i]) : ""}</span>
            <div className="col"><div className="fillb" style={{ height: (st.week[i] / top) * 100 + "%" }} /></div>
            <small>{name}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

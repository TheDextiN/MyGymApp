import { useState } from "react";
import { now, dateKey } from "../lib/dates.js";
import { activity, streaks } from "../lib/stats.js";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const level = n => (!n ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : 3); // heatmap colour strength

// 🔥 Weekly streak and a month calendar of training days.
export default function Progress({ data, onHistory }) {
  const [monthsBack, setMonthsBack] = useState(0);
  const days = activity(data);
  const goal = data.goal || 3;
  const { current, best, thisWeek } = streaks(days, goal, now);

  const first = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const blanks = (first.getDay() + 6) % 7; // the grid starts on Monday
  const dates = Array.from({ length }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1));
  const workouts = dates.filter(d => days.has(dateKey(d))).length;
  const todayKey = dateKey(now);

  return (
    <section className="card pad">
      <div className="streak">
        <div className="flame">{current ? "🔥" : "💤"}</div>
        <div className="grow">
          <b className="big">{current ? `${plural(current, "week")} in a row` : "Start a streak"}</b>
          <div className="mute small">This week: {thisWeek}/{goal} days{thisWeek >= goal ? " ✓" : ""} · Best: {plural(best, "week")}</div>
        </div>
        <button className="pill" onClick={() => onHistory()}>History</button>
      </div>
      <div className="weekdots">
        {Array.from({ length: goal }, (_, i) => <i key={i} className={i < thisWeek ? "on" : ""} />)}
      </div>

      <div className="row between month">
        <button className="link" aria-label="Previous month" onClick={() => setMonthsBack(m => m + 1)}>‹</button>
        <div className="center">
          <b>{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</b>
          <div className="mute small">{plural(workouts, "workout")}</div>
        </div>
        <button className="link" aria-label="Next month" disabled={monthsBack === 0} onClick={() => setMonthsBack(m => Math.max(0, m - 1))}>›</button>
      </div>
      <div className="heat">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <small key={i}>{d}</small>)}
        {Array.from({ length: blanks }, (_, i) => <span key={"b" + i} />)}
        {dates.map(d => {
          const key = dateKey(d), n = days.get(key) || 0;
          const cls = `c l${level(n)}` + (key === todayKey ? " today" : d > now ? " future" : "");
          const title = `${d.toLocaleDateString()}: ${n ? plural(n, "exercise") : "rest"}`;
          return n
            ? <button key={key} className={cls + " tap"} title={title} aria-label={title + ", open in history"} onClick={() => onHistory(key)}>{d.getDate()}</button>
            : <span key={key} className={cls} title={title}>{d.getDate()}</span>;
        })}
      </div>
      <div className="legend small mute"><span>Rest</span><i className="c l0" /><i className="c l1" /><i className="c l2" /><i className="c l3" /><span>More</span></div>
    </section>
  );
}

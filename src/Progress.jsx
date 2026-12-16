import { useState } from "react";
import { now } from "./dates.js";
import { key, activity, streaks } from "./stats.js";


export default function Progress({ S }) {
  const [offset, setOffset] = useState(0); // months back from now
  const act = activity(S);
  const goal = S.goal || 3;
  const { current, best, thisWeek } = streaks(act, goal, now);

  const first = new Date(now.getFullYear(), now.getMonth() - offset, 1);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday-first grid
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))];
  const monthCount = cells.filter(d => d && act.has(key(d))).length;
  const level = n => (!n ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : 3);
  const todayKey = key(now);

  return (
    <section className="card pad">
      <div className="streak">
        <div className="flame">{current ? "ðŸ”¥" : "ðŸ’¤"}</div>
        <div>
          <b className="big">{current ? `${current} week${current > 1 ? "s" : ""} in a row` : "Start a streak"}</b>
          <div className="mute small">This week: {thisWeek}/{goal} days{thisWeek >= goal ? " âœ“" : ""} Â· Best: {best} week{best === 1 ? "" : "s"}</div>
        </div>
      </div>
      <div className="weekdots">
        {Array.from({ length: goal }, (_, i) => <i key={i} className={i < thisWeek ? "on" : ""} />)}
      </div>

      <div className="row between month">
        <button className="link" aria-label="Previous month" onClick={() => setOffset(o => o + 1)}>â€¹</button>
        <div className="center"><b>{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</b><div className="mute small">{monthCount} workout{monthCount === 1 ? "" : "s"}</div></div>
        <button className="link" aria-label="Next month" disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - 1))}>â€º</button>
      </div>
      <div className="heat">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <small key={i}>{d}</small>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = key(d), n = act.get(k) || 0, future = d > now && k !== todayKey;
          return <span key={i} className={`c l${level(n)}` + (k === todayKey ? " today" : "") + (future ? " future" : "")} title={`${d.toLocaleDateString()}: ${n ? n + " exercises" : "rest"}`}>{d.getDate()}</span>;
        })}
      </div>
      <div className="legend small mute"><span>Rest</span><i className="c l0" /><i className="c l1" /><i className="c l2" /><i className="c l3" /><span>More</span></div>
    </section>
  );
}

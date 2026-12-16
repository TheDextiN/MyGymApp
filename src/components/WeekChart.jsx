import { DAY_SHORT, keyOfWeekday } from "../lib/dates.js";

// "This week": one bar per day, its height = exercises planned, filled part = exercises done.
export default function WeekChart({ data }) {
  const planned = i => (data.plan[i] || []).length;
  const done = i => (data.plan[i] || []).filter(e => (data.done[keyOfWeekday(i)] || []).includes(e.uid)).length;
  const most = Math.max(1, ...DAY_SHORT.map((_, i) => planned(i)));
  return (
    <section className="card pad">
      <b>This week</b>
      <div className="bars">
        {DAY_SHORT.map((name, i) => (
          <div className="bar" key={name}>
            <div className="col">
              <div className="pl" style={{ height: (planned(i) / most) * 100 + "%" }}>
                <div className="dn" style={{ height: planned(i) ? (done(i) / planned(i)) * 100 + "%" : 0 }} />
              </div>
            </div>
            <small>{name}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

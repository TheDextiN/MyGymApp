import { dayTitle } from "../../shared/workout.js";
import { DAY_NAMES, todayIndex } from "../lib/dates.js";

const RING = 213.6; // circumference of the progress ring (r = 34)

// The orange card: progress ring, "Chest Day", weekday, and how many exercises are done.
export default function DayHeader({ day, exercises, doneCount }) {
  const pct = exercises.length ? Math.round((doneCount / exercises.length) * 100) : 0;
  return (
    <section className="hero">
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle cx="42" cy="42" r="34" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="9" />
        <circle className="ring" cx="42" cy="42" r="34" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - pct / 100)} transform="rotate(-90 42 42)" />
        <text x="42" y="48" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700">{pct}%</text>
      </svg>
      <div>
        <div className="big">{dayTitle(exercises)}</div>
        <div>{DAY_NAMES[day]}{day === todayIndex ? " · Today" : ""}</div>
        <div>{exercises.length ? `${doneCount} of ${exercises.length} exercises done` : "Not planned yet"}</div>
      </div>
    </section>
  );
}

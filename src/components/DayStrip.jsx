import { DAY_SHORT, dateOfWeekday } from "../lib/dates.js";

// Mon–Sun buttons with the date; a dot marks days that have exercises planned.
export default function DayStrip({ plan, day, onSelect }) {
  return (
    <div className="days">
      {DAY_SHORT.map((name, i) => {
        const planned = (plan[i] || []).length > 0;
        return (
          <button key={name} className={"day" + (i === day ? " sel" : "")} onClick={() => onSelect(i)}>
            <small>{name}</small><b>{dateOfWeekday(i).getDate()}</b>
            <i style={{ background: planned ? (i === day ? "#fff" : "var(--acc)") : "transparent" }} />
          </button>
        );
      })}
    </div>
  );
}

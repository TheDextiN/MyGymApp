import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { dateKey } from "../lib/dates.js";
import { running, length, startGym, stopGym, timeByDay, gymStats, compareDay, setTimes, formatDuration, clock, MAX_SESSION } from "../lib/gym.js";

const timeOf = ms => new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

// The current time, refreshed every `every` ms while `active`
export function useNow(active, every = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [active, every]);
  return now;
}

// Today's gym timer: start / stop, a live clock, and how today compares with your average.
export default function GymTimer({ data, setData }) {
  const live = running(data);
  const now = useNow(!!live);
  const [result, setResult] = useState(null); // shown after stopping: { total, longest, diff }
  const key = dateKey(new Date(now));
  const today = timeByDay(data, now).get(key) || 0;
  const { avg, best } = gymStats(data, now);
  const sets = setTimes(data, key);

  const start = at => { setResult(null); setData(d => startGym(d, at)); };
  const stop = at => {
    const ended = stopGym(data, at);
    const total = timeByDay(ended, at).get(key) || 0;
    const cmp = compareDay(ended, key, total, at);
    if (cmp.longest) confetti({ particleCount: 120, spread: 70, origin: { y: 0.3 } });
    setResult({ total, ...cmp });
    setData(d => stopGym(d, at));
  };

  if (live) {
    const elapsed = length(live, now);
    const beatBest = best.key !== key ? today > best.ms && best.ms > 0 : false;
    // Looks forgotten: very long, or no set ticked for 90 minutes
    const idleSince = sets && sets.last > live.s ? sets.last : null;
    const forgot = elapsed > MAX_SESSION || (idleSince && now - idleSince > 90 * 60 * 1000);
    return (
      <section className="card gym on">
        <div className="row between">
          <div>
            <div className="small mute">⏱ At the gym since {timeOf(live.s)}</div>
            <b className="clock">{clock(elapsed)}</b>
          </div>
          <button className="btn stop" onClick={() => stop(Date.now())}>End</button>
        </div>
        {avg > 0 && (
          <>
            <div className="track"><i style={{ width: Math.min(100, (today / avg) * 100) + "%" }} className={today >= avg ? "over" : ""} /></div>
            <div className="small mute">
              {beatBest ? "🏆 Longest day at the gym yet!"
                : today < avg ? `${formatDuration(avg - today)} to reach your average (${formatDuration(avg)})`
                : `💪 ${formatDuration(today - avg)} over your average (${formatDuration(avg)})`}
            </div>
          </>
        )}
        {forgot && (
          <div className="warn small row between gap">
            <span>Forgot to stop the timer?</span>
            {idleSince && <button className="pill" onClick={() => stop(idleSince)}>End at last set ({timeOf(idleSince)})</button>}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="card gym">
      {result && (
        <div className="done-msg small">
          {result.longest ? "🏆 " : "✅ "}Saved: <b>{formatDuration(result.total)}</b> at the gym today
          {result.longest ? " — your longest yet!" : result.diff != null && Math.abs(result.diff) >= 60000
            ? ` · ${formatDuration(Math.abs(result.diff))} ${result.diff > 0 ? "longer" : "shorter"} than your average` : ""}
        </div>
      )}
      <div className="row between gap">
        <div>
          <b>{today ? `⏱ ${formatDuration(today)} at the gym today` : "⏱ Gym timer"}</b>
          <div className="small mute">
            {!today && sets ? `You started logging sets at ${timeOf(sets.first)}.` : avg ? `Your average visit: ${formatDuration(avg)}` : "Track how long you train."}
          </div>
        </div>
        <div className="row gap">
          {!today && sets && <button className="pill" onClick={() => start(sets.first)}>From {timeOf(sets.first)}</button>}
          <button className="btn" onClick={() => start(Date.now())}>{today ? "Start again" : "Start"}</button>
        </div>
      </div>
    </section>
  );
}

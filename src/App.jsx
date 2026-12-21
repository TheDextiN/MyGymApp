import { useState } from "react";
import useAppData from "./hooks/useAppData.js";
import useCatalog from "./hooks/useCatalog.js";
import { now, todayIndex, keyOfWeekday } from "./lib/dates.js";
import { addExercise, addCustomExercise, customKey } from "./lib/plan.js";
import DayStrip from "./components/DayStrip.jsx";
import DayHeader from "./components/DayHeader.jsx";
import ExerciseList from "./components/ExerciseList.jsx";
import WeekChart from "./components/WeekChart.jsx";
import Progress from "./components/Progress.jsx";
import RestTimer, { unlockAudio } from "./components/RestTimer.jsx";
import Library from "./components/Library.jsx";
import DemoModal from "./components/DemoModal.jsx";
import Settings from "./components/settings/Settings.jsx";
import History from "./components/History.jsx";
import GymTimer from "./components/GymTimer.jsx";
import GymTime from "./components/GymTime.jsx";
import ExerciseProgress from "./components/ExerciseProgress.jsx";

export default function App() {
  const account = useAppData();
  const { data, setData } = account;
  const catalog = useCatalog();
  const [day, setDay] = useState(todayIndex);    // selected weekday, 0 = Monday
  const [sheet, setSheet] = useState(null);      // "library" | "settings" | "history" | null
  const [historyDay, setHistoryDay] = useState(null); // day to show first in history ("Y-M-D")
  const [progressKey, setProgressKey] = useState(null); // exercise shown in the progress sheet
  const [demoKey, setDemoKey] = useState(null);  // exercise shown in the demo popup
  const [rest, setRest] = useState(null);        // running rest timer: { end, total }

  if (!data) return null;

  const exercises = data.plan[day] || [];
  const doneIds = data.done[keyOfWeekday(day)] || [];
  const doneCount = exercises.filter(e => doneIds.includes(e.uid)).length;
  const library = [...catalog.exercises, ...data.custom.map(c => ({ key: customKey(c.name), name: c.name, group: "Custom", sets: c.sets, reps: c.reps, c: 0 }))];

  // An exercise's name: from the plan, the library, or a custom exercise's key ("c:Name")
  const nameOf = k => Object.values(data.plan).flat().find(e => e.key === k)?.name || catalog.byKey.get(k)?.name || (k.startsWith("c:") ? k.slice(2) : k.replace(/_/g, " "));
  const openHistory = key => { setHistoryDay(key || null); setSheet("history"); };

  const startRest = () => {
    unlockAudio(); // a tap is needed before the browser allows the end-of-rest beep
    setRest({ end: Date.now() + data.rest * 1000, total: data.rest });
  };
  const adjustRest = secs => {
    setRest(r => r && { end: r.end + secs * 1000, total: Math.max(15, r.total + secs) });
    setData(d => ({ ...d, rest: Math.max(15, d.rest + secs) })); // remember the preferred length
  };

  return (
    <>
      <header>
        <h1>Gym Planner</h1>
        <p className="mute">{now.toLocaleDateString(undefined, { month: "long", day: "numeric" })}</p>
      </header>
      {account.mode === "guest" && (
        <button className="guest small" onClick={() => setSheet("settings")}>
          Guest mode: your data is deleted when you close the app. <b>Save it with a username →</b>
        </button>
      )}

      <DayStrip plan={data.plan} day={day} onSelect={setDay} />
      <DayHeader day={day} exercises={exercises} doneCount={doneCount} />
      {day === todayIndex && <GymTimer data={data} setData={setData} />}
      <ExerciseList data={data} setData={setData} day={day} byKey={catalog.byKey} onDemo={setDemoKey} onSetDone={startRest} onProgress={setProgressKey} />
      <WeekChart data={data} />
      <GymTime data={data} />
      <Progress data={data} onHistory={openHistory} />

      <RestTimer rest={rest} onAdjust={adjustRest} onClose={() => setRest(null)} />
      <div className="dock">
        <button className="fab" onClick={() => setSheet("library")}>+ Add exercises</button>
        <button className="gear" aria-label="Settings" onClick={() => setSheet("settings")}>⚙️</button>
      </div>

      {sheet === "library" && (
        <Library
          exercises={library}
          total={catalog.byKey.size}
          addedKeys={exercises.map(e => e.key)}
          onAdd={ex => setData(d => addExercise(d, day, ex))}
          onAddCustom={c => setData(d => addCustomExercise(d, day, c))}
          onDemo={setDemoKey}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "settings" && <Settings data={data} setData={setData} account={account} nameOf={nameOf} onClose={() => setSheet(null)} />}
      {sheet === "history" && (
        <History data={data} setData={setData} nameOf={nameOf} focusKey={historyDay} onProgress={setProgressKey} onClose={() => setSheet(null)} />
      )}
      {progressKey && <ExerciseProgress name={nameOf(progressKey)} exerciseKey={progressKey} logs={data.logs} onClose={() => setProgressKey(null)} />}
      <DemoModal ex={catalog.byKey.get(demoKey)} onClose={() => setDemoKey(null)} />
    </>
  );
}

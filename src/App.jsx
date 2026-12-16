import { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { DN, FULL, norm, defaultState, hasPlan, loadLocal, saveLocal, api } from "./store.js";
import { now, todayIdx, dayDate, dkey } from "./dates.js";
import Demo from "./Demo.jsx";
import Library from "./Library.jsx";
import DemoModal from "./DemoModal.jsx";

const uid = () => Date.now() + Math.random().toString(36).slice(2, 5);

export default function App() {
  const [S, setS] = useState(null);          // { plan, done, custom }
  const [remote, setRemote] = useState(false); // true when a server database is available
  const [EX, setEX] = useState([]);
  const [sel, setSel] = useState(todayIdx);
  const [libOpen, setLibOpen] = useState(false);
  const [demoKey, setDemoKey] = useState(null);
  const timer = useRef();

  // Exercise catalog (887 exercises from free-exercise-db)
  useEffect(() => {
    fetch("/exercises.json").then(r => r.json()).then(a =>
      setEX(a.map(x => ({ key: x.i, name: x.n, group: x.g, equip: x.e, level: x.l, sets: x.s, reps: x.r, ins: x.t, c: x.c }))));
  }, []);

  // Load state: server database if available, otherwise this device, otherwise the default plan
  useEffect(() => {
    (async () => {
      const local = loadLocal();
      let state = hasPlan(local) ? local : defaultState();
      let hasServer = false;
      try {
        const r = await api("GET");
        hasServer = r.storage;
        if (r.storage && r.state) state = norm(r.state);
      } catch { /* no API (e.g. local dev): stay on this device */ }
      setS(state);
      setRemote(hasServer);
    })();
  }, []);

  // Save on every change (device immediately, server after a short pause)
  useEffect(() => {
    if (!S) return;
    saveLocal(S);
    if (remote) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => api("PUT", S).catch(() => {}), 400);
    }
  }, [S, remote]);

  const exm = useMemo(() => new Map(EX.map(e => [e.key, e])), [EX]);
  if (!S) return null;

  const plan = S.plan[sel] || [];
  const dk = dkey(sel);
  const doneIds = S.done[dk] || [];
  const doneCount = plan.filter(e => doneIds.includes(e.uid)).length;
  const pct = plan.length ? Math.round(doneCount / plan.length * 100) : 0;
  const catalog = [...EX, ...S.custom.map(c => ({ key: "c:" + c.name, name: c.name, group: "Custom", sets: c.sets, reps: c.reps, c: 0 }))];
  const setPlan = list => setS(s => ({ ...s, plan: { ...s.plan, [sel]: list } }));

  const toggle = id => {
    const was = doneIds.includes(id);
    const next = was ? doneIds.filter(x => x !== id) : [...doneIds, id];
    if (!was && plan.every(x => next.includes(x.uid))) confetti({ particleCount: 140, spread: 80, origin: { y: 0.7 } });
    setS(s => ({ ...s, done: { ...s.done, [dk]: next } }));
  };
  const add = e => {
    if (plan.some(x => x.key === e.key)) return;
    setPlan([...plan, { uid: uid(), key: e.key, name: e.name, group: e.group, sets: e.sets, reps: e.reps }]);
  };
  const addCustom = c => {
    const key = "c:" + c.name;
    setS(s => ({
      ...s,
      custom: s.custom.some(x => x.name === c.name) ? s.custom : [...s.custom, c],
      plan: plan.some(x => x.key === key) ? s.plan : { ...s.plan, [sel]: [...plan, { uid: uid(), key, name: c.name, group: "Custom", sets: c.sets, reps: c.reps }] },
    }));
  };
  const resetPlan = () => {
    if (confirm("Replace all days with the default weekly plan? Your completed history is kept.")) setS(s => ({ ...s, plan: defaultState().plan }));
  };
  const exportData = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" }));
    a.download = "gym-backup.json";
    a.click();
  };
  const importData = e => {
    const f = e.target.files[0];
    if (f) f.text().then(t => setS(norm(JSON.parse(t)))).catch(() => alert("That file isn’t a valid backup."));
  };
  const weekDone = i => (S.plan[i] || []).filter(e => (S.done[dkey(i)] || []).includes(e.uid)).length;
  const maxPlanned = Math.max(1, ...DN.map((_, i) => (S.plan[i] || []).length));

  return (
    <>
      <header className="row between"><div><h1>Gym Planner</h1><p className="mute">{now.toLocaleDateString(undefined, { month: "long", day: "numeric" })}</p></div></header>

      <div className="days">
        {DN.map((n, i) => (
          <button key={n} className={"day" + (i === sel ? " sel" : "")} onClick={() => setSel(i)}>
            <small>{n}</small><b>{dayDate(i).getDate()}</b>
            <i style={{ background: (S.plan[i] || []).length ? (i === sel ? "#fff" : "var(--acc)") : "transparent" }} />
          </button>
        ))}
      </div>

      <section className="hero">
        <svg width="84" height="84" viewBox="0 0 84 84">
          <circle cx="42" cy="42" r="34" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="9" />
          <circle className="ring" cx="42" cy="42" r="34" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeDasharray="213.6" strokeDashoffset={213.6 * (1 - pct / 100)} transform="rotate(-90 42 42)" />
          <text x="42" y="48" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700">{pct}%</text>
        </svg>
        <div>
          <div className="big">{FULL[sel]}{sel === todayIdx ? " · Today" : ""}</div>
          <div>{plan.length ? `${doneCount} of ${plan.length} exercises done` : "Not planned yet"}</div>
        </div>
      </section>

      <div className="list">
        {plan.length === 0 && <div className="empty">Tap “Add exercises” to plan this day.</div>}
        {plan.map(e => {
          const k = doneIds.includes(e.uid), ex = exm.get(e.key);
          return (
            <div key={e.uid} className={"ex card" + (k ? " done" : "")}>
              <button className="chk" aria-label="Toggle complete" onClick={() => toggle(e.uid)}>{k ? "✓" : ""}</button>
              {ex && ex.c > 0 && <button style={{ border: 0, background: "none", padding: 0 }} onClick={() => setDemoKey(e.key)}><Demo ex={ex} /></button>}
              <div className="info"><div className="nm">{e.name}</div><div className="mute small">{e.sets} × {e.reps} · {e.group}</div></div>
              <button className="x" aria-label="Remove" onClick={() => setPlan(plan.filter(x => x.uid !== e.uid))}>✕</button>
            </div>
          );
        })}
      </div>

      <section className="card pad">
        <b>This week</b>
        <div className="bars">
          {DN.map((n, i) => {
            const p = (S.plan[i] || []).length;
            return (
              <div className="bar" key={n}>
                <div className="col"><div className="pl" style={{ height: (p / maxPlanned) * 100 + "%" }}><div className="dn" style={{ height: p ? (weekDone(i) / p) * 100 + "%" : 0 }} /></div></div>
                <small>{n}</small>
              </div>
            );
          })}
        </div>
      </section>

      <p className="center mute small">
        <button className="link" onClick={resetPlan}>Reset to default plan</button> · <button className="link" onClick={exportData}>Export backup</button> · <label className="link">Import backup<input type="file" accept="application/json" hidden onChange={importData} /></label>
        <br />{remote ? "Synced to your database" : "Saved on this device only"}
      </p>

      <button className="fab" onClick={() => setLibOpen(true)}>+ Add exercises</button>
      {libOpen && <Library catalog={catalog} exm={exm} planKeys={plan.map(p => p.key)} onAdd={add} onCustom={addCustom} onDemo={setDemoKey} onClose={() => setLibOpen(false)} />}
      <DemoModal ex={exm.get(demoKey)} onClose={() => setDemoKey(null)} />
    </>
  );
}

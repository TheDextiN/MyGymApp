import { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { DN, FULL, norm, defaultState, hasPlan, loadLocal, saveLocal, loadGuest, saveGuest, api, userApi, getSession, setSession } from "./store.js";
import { now, todayIdx, dayDate, dkey, parseKey } from "./dates.js";
import Demo from "./Demo.jsx";
import SetLogger from "./SetLogger.jsx";
import RestTimer, { unlockAudio } from "./RestTimer.jsx";
import Settings from "./Settings.jsx";
import Progress from "./Progress.jsx";
import Library from "./Library.jsx";
import DemoModal from "./DemoModal.jsx";

const uid = () => Date.now() + Math.random().toString(36).slice(2, 5);

export default function App() {
  const [S, setS] = useState(null);          // { plan, done, custom }
  const [remote, setRemote] = useState(false); // true when signed in to the server database
  const [user, setUser] = useState(null);      // { username, hasPin } when signed in
  const [guest, setGuest] = useState(false);   // database on but no username: nothing is saved past this session
  const [EX, setEX] = useState([]);
  const [sel, setSel] = useState(todayIdx);
  const [libOpen, setLibOpen] = useState(false);
  const [setOpen, setSetOpen] = useState(false); // settings sheet
  const [demoKey, setDemoKey] = useState(null);
  const [openUid, setOpenUid] = useState(null); // exercise whose set logger is expanded
  const [rest, setRest] = useState(null);       // { end, total } while the rest timer runs
  const timer = useRef();

  // Exercise catalog (887 exercises from free-exercise-db)
  useEffect(() => {
    fetch("/exercises.json").then(r => r.json()).then(a =>
      setEX(a.map(x => ({ key: x.i, name: x.n, group: x.g, equip: x.e, level: x.l, sets: x.s, reps: x.r, ins: x.t, c: x.c }))));
  }, []);

  // Load state: the signed-in user's data from the database; without a database, this device only
  useEffect(() => {
    (async () => {
      const sess = getSession();
      const local = loadLocal(sess?.username);
      const fallback = hasPlan(local) ? local : defaultState();
      try {
        const r = await api("GET");
        if (!r.storage) { setS(fallback); return; } // server has no database
        setUser({ username: r.username, hasPin: r.hasPin });
        setRemote(true);
        setS(r.state ? norm(r.state) : fallback);
      } catch (e) {
        if (e.status === 401) { // database on, no username here: guest, data kept for this session only
          setSession(null); setGuest(true);
          setS(loadGuest() || defaultState());
          return;
        }
        // No API (local dev) or offline: use this device's copy, and keep syncing if signed in
        if (sess) { setUser({ username: sess.username, hasPin: null }); setRemote(true); }
        setS(fallback);
      }
    })();
  }, []);

  // Save on every change (device immediately, server after a short pause)
  useEffect(() => {
    if (!S) return;
    if (guest) { saveGuest(S); return; }
    saveLocal(S, user?.username);
    if (remote) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => api("PUT", S).catch(() => {}), 400);
    }
  }, [S, remote, user, guest]);

  const exm = useMemo(() => new Map(EX.map(e => [e.key, e])), [EX]);

  if (!S) return null;

  // Guest picked a username in Settings: from now on everything is saved under it
  const signedIn = (u, state) => {
    saveGuest(null);
    setGuest(false);
    setUser({ username: u.username, hasPin: u.hasPin });
    setRemote(true);
    setS(state);
  };

  const setPin = async pin => {
    try { await userApi({ action: "setPin", pin }); }
    catch (e) { if (e.status === 409) setUser(u => ({ ...u, hasPin: true })); throw e; } // already had one
    setUser(u => ({ ...u, hasPin: true }));
  };
  const switchUser = async () => {
    const warn = user.hasPin ? "" : "\n\nYou haven't set a PIN, so you will NOT be able to get back into this username.";
    if (!confirm(`Sign out of “${user.username}”? You'll continue as a guest.` + warn)) return;
    clearTimeout(timer.current);
    try { await api("PUT", S); await userApi({ action: "logout" }); } catch { /* offline: still sign out here */ }
    setSession(null);
    location.reload();
  };

  const plan = S.plan[sel] || [];
  const dk = dkey(sel);
  const doneIds = S.done[dk] || [];
  const doneCount = plan.filter(e => doneIds.includes(e.uid)).length;
  const pct = plan.length ? Math.round(doneCount / plan.length * 100) : 0;
  // Workout name from the day's muscle groups, most frequent first, e.g. "Chest Day" or "Core & Cardio Day"
  const groupCount = plan.reduce((m, e) => m.set(e.group, (m.get(e.group) || 0) + 1), new Map());
  const groups = [...groupCount.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);
  const dayTitle = !groups.length ? "Rest Day" : groups.length > 2 ? "Full Body Day" : groups.join(" & ") + " Day";
  const catalog = [...EX, ...S.custom.map(c => ({ key: "c:" + c.name, name: c.name, group: "Custom", sets: c.sets, reps: c.reps, c: 0 }))];
  const setPlan = list => setS(s => ({ ...s, plan: { ...s.plan, [sel]: list } }));

  const toggle = (id, force) => {
    const was = doneIds.includes(id);
    if (force !== undefined && force === was) return;
    const next = was ? doneIds.filter(x => x !== id) : [...doneIds, id];
    if (!was && plan.every(x => next.includes(x.uid))) confetti({ particleCount: 140, spread: 80, origin: { y: 0.7 } });
    setS(s => ({ ...s, done: { ...s.done, [dk]: next } }));
  };

  // Set logging: logs are keyed by exercise (not plan entry) so "last time" works across days
  const dayLogs = S.logs[dk] || {};
  const setRows = (key, rows) => setS(s => ({ ...s, logs: { ...s.logs, [dk]: { ...(s.logs[dk] || {}), [key]: rows } } }));
  const lastFor = key => {
    const cur = parseKey(dk);
    let best = null;
    for (const [k, m] of Object.entries(S.logs)) {
      const sets = (m[key] || []).filter(x => x.d);
      const t = parseKey(k);
      if (sets.length && t < cur && (!best || t > best.t)) best = { t, sets };
    }
    return best && { sets: best.sets, label: best.t.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) };
  };
  const startRest = (secs = S.rest) => setRest({ end: Date.now() + secs * 1000, total: secs });
  const adjustRest = d => {
    setRest(r => r && { end: r.end + d * 1000, total: Math.max(15, r.total + d) });
    setS(s => ({ ...s, rest: Math.max(15, s.rest + d) })); // remember the preferred rest length
  };
  const onSetDone = (e, allDone) => {
    unlockAudio();
    if (allDone) { toggle(e.uid, true); setOpenUid(null); }
    startRest();
  };
  const summary = e => {
    const rows = dayLogs[e.key] || [], n = rows.filter(r => r.d).length;
    const w = e.w ?? S.defaults.w;
    if (!n) return `${e.sets} × ${e.reps}` + (w ? ` @ ${w} kg` : "") + ` · ${e.group}`;
    const top = Math.max(0, ...rows.filter(r => r.d).map(r => Number(r.w) || 0));
    return `${n}/${rows.length} sets` + (top ? ` · top ${top} kg` : "") + ` · ${e.group}`;
  };
  const add = e => {
    if (plan.some(x => x.key === e.key)) return;
    const d = S.defaults;
    setPlan([...plan, { uid: uid(), key: e.key, name: e.name, group: e.group, sets: d.sets || e.sets, reps: d.reps || e.reps }]);
  };
  const addCustom = c => {
    const key = "c:" + c.name;
    setS(s => ({
      ...s,
      custom: s.custom.some(x => x.name === c.name) ? s.custom : [...s.custom, c],
      plan: plan.some(x => x.key === key) ? s.plan : { ...s.plan, [sel]: [...plan, { uid: uid(), key, name: c.name, group: "Custom", sets: c.sets, reps: c.reps }] },
    }));
  };
  // Overwrite sets / reps / weight of every exercise on every day with the global defaults
  const applyAll = () => {
    const d = S.defaults;
    if (!confirm(`Set every exercise in your weekly plan to ${d.sets} × ${d.reps}${d.w ? ` @ ${d.w} kg` : ""}? Each exercise's own weight is replaced.`)) return;
    setS(s => ({
      ...s,
      plan: Object.fromEntries(Object.entries(s.plan).map(([day, list]) => [day, list.map(({ w, ...x }) => ({ ...x, sets: d.sets || x.sets, reps: d.reps || x.reps }))])),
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
      {guest && <button className="guest small" onClick={() => setSetOpen(true)}>Guest mode: your data is deleted when you close the app. <b>Save it with a username →</b></button>}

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
          <div className="big">{dayTitle}</div>
          <div>{FULL[sel]}{sel === todayIdx ? " · Today" : ""}</div>
          <div>{plan.length ? `${doneCount} of ${plan.length} exercises done` : "Not planned yet"}</div>
        </div>
      </section>

      <div className="list">
        {plan.length === 0 && <div className="empty">Tap “Add exercises” to plan this day.</div>}
        {plan.map(e => {
          const k = doneIds.includes(e.uid), ex = exm.get(e.key), open = openUid === e.uid;
          return (
            <div key={e.uid} className={"card exwrap" + (k ? " done" : "") + (open ? " open" : "")}>
              <div className="ex">
                <button className="chk" aria-label="Toggle complete" onClick={() => toggle(e.uid)}>{k ? "✓" : ""}</button>
                {ex && ex.c > 0 && <button style={{ border: 0, background: "none", padding: 0 }} onClick={() => setDemoKey(e.key)}><Demo ex={ex} /></button>}
                <button className="info" onClick={() => setOpenUid(open ? null : e.uid)} aria-expanded={open}>
                  <div className="nm">{e.name}</div>
                  <div className="mute small">{summary(e)} <span className="caret">{open ? "▴" : "▾ Log sets"}</span></div>
                </button>
                <button className="x" aria-label="Remove" onClick={() => setPlan(plan.filter(x => x.uid !== e.uid))}>✕</button>
              </div>
              {open && <SetLogger entry={e} rows={dayLogs[e.key] || []} last={lastFor(e.key)} globalW={S.defaults.w} onChange={rows => setRows(e.key, rows)} onSetDone={all => onSetDone(e, all)} />}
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

      <Progress S={S} />

      <RestTimer rest={rest} onAdjust={adjustRest} onClose={() => setRest(null)} />
      <div className="dock">
        <button className="fab" onClick={() => setLibOpen(true)}>+ Add exercises</button>
        <button className="gear" aria-label="Settings" onClick={() => setSetOpen(true)}>⚙️</button>
      </div>
      {setOpen && <Settings S={S} setS={setS} remote={remote} user={user} guest={guest} onSignedIn={signedIn} onSetPin={setPin} onSwitchUser={switchUser} onApplyAll={applyAll} onReset={resetPlan} onExport={exportData} onImport={importData} onClose={() => setSetOpen(false)} />}
      {libOpen && <Library catalog={catalog} exm={exm} planKeys={plan.map(p => p.key)} onAdd={add} onCustom={addCustom} onDemo={setDemoKey} onClose={() => setLibOpen(false)} />}
      <DemoModal ex={exm.get(demoKey)} onClose={() => setDemoKey(null)} />
    </>
  );
}

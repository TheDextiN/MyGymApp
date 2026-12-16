import { useState } from "react";
import Demo from "./Demo.jsx";

const GROUPS = ["All", "Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio", "Stretch", "Custom"];
const EQS = ["All", "body only", "dumbbell", "barbell", "machine", "cable", "kettlebells", "bands", "other"];

export default function Library({ catalog, exm, planKeys, onAdd, onCustom, onDemo, onClose }) {
  const [q, setQ] = useState(""), [grp, setGrp] = useState("All"), [eq, setEq] = useState("All");
  const [cn, setCn] = useState(""), [cs, setCs] = useState(3), [cr, setCr] = useState(10);
  const needle = q.toLowerCase();
  const matches = catalog.filter(e => (grp === "All" || e.group === grp) && (eq === "All" || e.equip === eq) && e.name.toLowerCase().includes(needle));

  const addCustom = () => {
    const name = cn.trim();
    if (!name) return;
    onCustom({ name, sets: +cs || 3, reps: +cr || 10 });
    setCn("");
  };

  return (
    <div className="sheet open">
      <div className="panel">
        <div className="row between"><b className="big">Exercise library</b><button className="link" onClick={onClose}>Done</button></div>
        <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${exm.size} exercises`} />
        <div className="chips">{GROUPS.map(g => <button key={g} className={"chip" + (g === grp ? " on" : "")} onClick={() => setGrp(g)}>{g}</button>)}</div>
        <div className="chips sm">{EQS.map(g => <button key={g} className={"chip" + (g === eq ? " on" : "")} onClick={() => setEq(g)}>{g === "All" ? "Any equipment" : g}</button>)}</div>
        <div className="scroll">
          {matches.slice(0, 60).map(e => {
            const added = planKeys.includes(e.key);
            return (
              <div className="lib card" key={e.key}>
                <Demo ex={e} />
                <div className="info" style={{ flex: 1, minWidth: 0 }}>
                  <div className="nm">{e.name}</div>
                  <div className="mute small">{e.sets} × {e.reps} · {e.group}{e.equip ? " · " + e.equip : ""}</div>
                </div>
                {e.c > 0 && <button className="pill" onClick={() => onDemo(e.key)}>Demo</button>}
                <button className="btn" disabled={added} onClick={() => onAdd(e)}>{added ? "Added" : "Add"}</button>
              </div>
            );
          })}
          {!matches.length && <p className="empty">No matches</p>}
          {matches.length > 60 && <p className="center mute small">Showing 60 of {matches.length}. Search or filter to narrow.</p>}
        </div>
        <div className="row gap custom">
          <input type="text" value={cn} onChange={e => setCn(e.target.value)} placeholder="Custom exercise" />
          <input type="number" min="1" value={cs} onChange={e => setCs(e.target.value)} aria-label="Sets" />
          <input type="number" min="1" value={cr} onChange={e => setCr(e.target.value)} aria-label="Reps" />
          <button className="btn" onClick={addCustom}>Add</button>
        </div>
      </div>
    </div>
  );
}

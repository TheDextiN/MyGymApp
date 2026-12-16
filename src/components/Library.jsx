import { useState } from "react";
import Demo from "./Demo.jsx";

const GROUPS = ["All", "Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio", "Stretch", "Custom"];
const EQUIPMENT = ["All", "body only", "dumbbell", "barbell", "machine", "cable", "kettlebells", "bands", "other"];
const SHOWN = 60;

// Bottom sheet for adding exercises: search, filter by muscle group and equipment, or create a custom one.
export default function Library({ exercises, total, addedKeys, onAdd, onAddCustom, onDemo, onClose }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [equip, setEquip] = useState("All");
  const [custom, setCustom] = useState({ name: "", sets: 3, reps: 10 });

  const needle = query.toLowerCase();
  const matches = exercises.filter(e => (group === "All" || e.group === group) && (equip === "All" || e.equip === equip) && e.name.toLowerCase().includes(needle));

  const addCustom = () => {
    const name = custom.name.trim();
    if (!name) return;
    onAddCustom({ name, sets: +custom.sets || 3, reps: +custom.reps || 10 });
    setCustom(c => ({ ...c, name: "" }));
  };

  return (
    <div className="sheet open">
      <div className="panel">
        <div className="row between"><b className="big">Exercise library</b><button className="link" onClick={onClose}>Done</button></div>
        <input type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder={`Search ${total} exercises`} />
        <div className="chips">{GROUPS.map(g => <button key={g} className={"chip" + (g === group ? " on" : "")} onClick={() => setGroup(g)}>{g}</button>)}</div>
        <div className="chips sm">{EQUIPMENT.map(g => <button key={g} className={"chip" + (g === equip ? " on" : "")} onClick={() => setEquip(g)}>{g === "All" ? "Any equipment" : g}</button>)}</div>
        <div className="scroll">
          {matches.slice(0, SHOWN).map(e => {
            const added = addedKeys.includes(e.key);
            return (
              <div className="lib card" key={e.key}>
                <Demo ex={e} />
                <div className="info">
                  <div className="nm">{e.name}</div>
                  <div className="mute small">{e.sets} × {e.reps} · {e.group}{e.equip ? " · " + e.equip : ""}</div>
                </div>
                {e.c > 0 && <button className="pill" onClick={() => onDemo(e.key)}>Demo</button>}
                <button className="btn" disabled={added} onClick={() => onAdd(e)}>{added ? "Added" : "Add"}</button>
              </div>
            );
          })}
          {!matches.length && <p className="empty">No matches</p>}
          {matches.length > SHOWN && <p className="center mute small">Showing {SHOWN} of {matches.length}. Search or filter to narrow.</p>}
        </div>
        <div className="row gap custom">
          <input type="text" value={custom.name} onChange={e => setCustom(c => ({ ...c, name: e.target.value }))} placeholder="Custom exercise" />
          <input type="number" min="1" value={custom.sets} onChange={e => setCustom(c => ({ ...c, sets: e.target.value }))} aria-label="Sets" />
          <input type="number" min="1" value={custom.reps} onChange={e => setCustom(c => ({ ...c, reps: e.target.value }))} aria-label="Reps" />
          <button className="btn" onClick={addCustom}>Add</button>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import Demo from "./Demo.jsx";

const GROUPS = ["All", "Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio", "Stretch", "Custom"];
const LEVELS = ["beginner", "intermediate", "expert"];
const SHOWN = 60;
const title = s => s.replace(/\b\w/g, c => c.toUpperCase());
// Every value of a field across the library, most common first
const valuesOf = (list, pick) => {
  const count = new Map();
  for (const e of list) for (const v of [pick(e)].flat()) if (v) count.set(v, (count.get(v) || 0) + 1);
  return [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
};

// Bottom sheet for adding exercises: search; filter by muscle group, exact muscle, equipment and level; or create a custom one.
export default function Library({ exercises, total, addedKeys, onAdd, onAddCustom, onDemo, onClose }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [equip, setEquip] = useState("All");
  const [muscle, setMuscle] = useState("All");
  const [level, setLevel] = useState("All");
  const [custom, setCustom] = useState({ name: "", sets: 3, reps: 10 });

  const needle = query.toLowerCase();
  const equipment = ["All", ...valuesOf(exercises, e => e.equip)];
  const muscles = valuesOf(exercises, e => e.muscles || []).sort();
  const matches = exercises.filter(e =>
    (group === "All" || e.group === group) && (equip === "All" || e.equip === equip) &&
    (muscle === "All" || e.muscles?.includes(muscle)) && (level === "All" || e.level === level) &&
    e.name.toLowerCase().includes(needle));
  const filtered = group !== "All" || equip !== "All" || muscle !== "All" || level !== "All" || query;
  const clear = () => { setGroup("All"); setEquip("All"); setMuscle("All"); setLevel("All"); setQuery(""); };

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
        <div className="chips sm">{equipment.map(g => <button key={g} className={"chip" + (g === equip ? " on" : "")} onClick={() => setEquip(g)}>{g === "All" ? "Any equipment" : g}</button>)}</div>
        <div className="row gap filters">
          <select value={muscle} onChange={e => setMuscle(e.target.value)} aria-label="Target muscle">
            <option value="All">Any muscle</option>
            {muscles.map(m => <option key={m} value={m}>{title(m)}</option>)}
          </select>
          <select value={level} onChange={e => setLevel(e.target.value)} aria-label="Level">
            <option value="All">Any level</option>
            {LEVELS.map(l => <option key={l} value={l}>{title(l)}</option>)}
          </select>
          <span className="mute small grow">{matches.length} found</span>
          {filtered && <button className="link small" onClick={clear}>Clear</button>}
        </div>
        <div className="scroll">
          {matches.slice(0, SHOWN).map(e => {
            const added = addedKeys.includes(e.key);
            return (
              <div className="lib card" key={e.key}>
                <Demo ex={e} />
                <div className="info">
                  <div className="nm">{e.name}</div>
                  <div className="mute small">{e.sets} × {e.reps} · {e.muscles?.length ? title(e.muscles.join(", ")) : e.group}{e.equip ? " · " + e.equip : ""}{e.level ? " · " + e.level : ""}</div>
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

// Per-set weight × reps logging for one exercise on one day.
// Every set starts from the defaults (entry.sets / entry.reps, weight from Settings).
// Rows: { w?, r?, d } — w / r are only stored when a set is changed from the default.
const fmtSet = s => (s.w ? `${s.w}×` : "") + (s.r || "–");

export default function SetLogger({ entry, rows, last, globalW = "", onChange, onSetDone }) {
  const defW = entry.w ?? globalW, defR = String(entry.reps ?? "");
  const count = rows.length || Number(entry.sets) || 1;
  // A blank field on an unfinished set means "use the default"
  const clean = s => (s.d ? s : { d: false, ...(s.w ? { w: s.w } : {}), ...(s.r ? { r: s.r } : {}) });
  const list = Array.from({ length: count }, (_, i) => clean(rows[i] || { d: false }));
  const val = (s, f) => s[f] ?? (f === "w" ? defW : defR);

  const update = (i, patch) => onChange(list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const tick = i => {
    const s = list[i];
    if (s.d) return update(i, { d: false });
    // Freeze the values used for this set, so later default changes don't rewrite history
    const next = list.map((x, j) => (j === i ? { w: val(s, "w"), r: val(s, "r"), d: true } : x));
    onChange(next);
    onSetDone(next.every(x => x.d));
  };
  // Fill today's unfinished sets with last time's numbers
  const useLast = () => onChange(list.map((s, i) => {
    const l = last.sets[i] || last.sets.at(-1);
    return s.d ? s : { d: false, ...(l.w ? { w: l.w } : {}), ...(l.r ? { r: l.r } : {}) };
  }));
  const reset = () => onChange(list.map(s => (s.d ? s : { d: false })));
  const edited = list.some(s => !s.d && (s.w !== undefined || s.r !== undefined));

  return (
    <div className="sets">
      {last && (
        <div className="last small row between">
          <span>Last time ({last.label}): <b>{last.sets.map(fmtSet).join(", ")}</b></span>
          <button className="link small" onClick={useLast}>Use</button>
        </div>
      )}
      <div className="set head small mute"><span>Set</span><span>kg</span><span>Reps</span><span /></div>
      {list.map((s, i) => (
        <div key={i} className={"set" + (s.d ? " ok" : "")}>
          <span className="n">{i + 1}</span>
          <input type="number" inputMode="decimal" min="0" step="0.5" className={s.w !== undefined && s.w !== defW ? "edited" : ""} value={val(s, "w")} placeholder="kg" aria-label={`Set ${i + 1} weight`} onChange={e => update(i, { w: e.target.value })} />
          <input type="number" inputMode="numeric" min="0" className={s.r !== undefined && s.r !== defR ? "edited" : ""} value={val(s, "r")} placeholder="reps" aria-label={`Set ${i + 1} reps`} onChange={e => update(i, { r: e.target.value })} />
          <button className="chk" aria-label={`Complete set ${i + 1}`} onClick={() => tick(i)}>{s.d ? "✓" : ""}</button>
        </div>
      ))}
      <div className="row between">
        <button className="link small" onClick={() => onChange([...list, { d: false }])}>+ Add set</button>
        {edited && <button className="link small" onClick={reset}>Reset sets to default</button>}
        {count > 1 && <button className="link small mute" onClick={() => onChange(list.slice(0, -1))}>Remove last set</button>}
      </div>
    </div>
  );
}

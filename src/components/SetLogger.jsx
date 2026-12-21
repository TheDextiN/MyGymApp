// Logging weight × reps for each set of one exercise on one day.
// Every set starts from the defaults (entry.sets / entry.reps, weight from the exercise or Settings).
// For a rep range the box starts at the low end; type what you actually did.
// A set is { w?, r?, d, t? }: w / r are stored only when changed from the default; d = done; t = when it was ticked.
import { repRange } from "../lib/stats.js";

const formatSet = s => (s.w ? `${s.w}×` : "") + (s.r || "–");

export default function SetLogger({ entry, sets, last, suggestion, defaultWeight = "", onChange, onSetDone, onProgress }) {
  const range = repRange(entry.reps);
  const defaults = { w: entry.w ?? defaultWeight, r: String(range?.low ?? "") };
  const count = sets.length || Number(entry.sets) || 1;
  // A blank field on an unfinished set means "use the default"
  const tidy = s => (s.d ? s : { d: false, ...(s.w ? { w: s.w } : {}), ...(s.r ? { r: s.r } : {}) });
  const list = Array.from({ length: count }, (_, i) => tidy(sets[i] || { d: false }));
  const value = (s, field) => s[field] ?? defaults[field];
  const isEdited = (s, field) => s[field] !== undefined && s[field] !== defaults[field];
  const unfinished = fn => list.map((s, i) => (s.d ? s : fn(s, i)));

  const update = (i, patch) => onChange(list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const tick = i => {
    const s = list[i];
    if (s.d) return update(i, { d: false });
    // Store the numbers used, so changing a default later doesn't rewrite history
    const next = list.map((x, j) => (j === i ? { w: value(s, "w"), r: value(s, "r"), d: true, t: Date.now() } : x));
    onChange(next);
    onSetDone(next.every(x => x.d), i, next[i]);
  };
  const useLast = () => onChange(unfinished((_, i) => tidy({ ...(last.sets[i] || last.sets.at(-1)), d: false })));
  const resetToDefault = () => onChange(unfinished(() => ({ d: false })));
  const applySuggestion = () => onChange(unfinished(s => ({ ...s, w: String(suggestion.to) })));
  const anyEdited = list.some(s => !s.d && (s.w !== undefined || s.r !== undefined));
  const showSuggestion = suggestion && !list.every(s => s.d || Number(value(s, "w")) >= suggestion.to);

  return (
    <div className="sets">
      {showSuggestion && (
        <div className="up row between">
          <span>📈 You hit every rep at <b>{suggestion.from} kg</b> twice in a row. Time for <b>{suggestion.to} kg</b>!</span>
          <button className="btn" onClick={applySuggestion}>+{suggestion.step} kg</button>
        </div>
      )}
      {last && (
        <div className="last small row between">
          <span>Last time ({last.label}): <b>{last.sets.map(formatSet).join(", ")}</b></span>
          <button className="link small" onClick={useLast}>Use</button>
        </div>
      )}
      <div className="set head small mute"><span>Set</span><span>kg</span><span>{range?.timed ? "Sec" : "Reps"}</span><span /></div>
      {list.map((s, i) => (
        <div key={i} className={"set" + (s.d ? " ok" : "")}>
          <span className="n">{i + 1}</span>
          <input type="number" inputMode="decimal" min="0" step="0.5" className={isEdited(s, "w") ? "edited" : ""} value={value(s, "w")} placeholder="kg" aria-label={`Set ${i + 1} weight`} onChange={e => update(i, { w: e.target.value })} />
          <input type="number" inputMode="numeric" min="0" className={isEdited(s, "r") ? "edited" : ""} value={value(s, "r")} placeholder="reps" aria-label={`Set ${i + 1} reps`} onChange={e => update(i, { r: e.target.value })} />
          <button className="chk" aria-label={`Complete set ${i + 1}`} onClick={() => tick(i)}>{s.d ? "✓" : ""}</button>
        </div>
      ))}
      <div className="row between">
        <button className="link small" onClick={() => onChange([...list, { d: false }])}>+ Add set</button>
        {anyEdited && <button className="link small" onClick={resetToDefault}>Reset sets to default</button>}
        {count > 1 && <button className="link small mute" onClick={() => onChange(list.slice(0, -1))}>Remove last set</button>}
      </div>
      {onProgress && <button className="link small left" onClick={onProgress}>📊 Progress & records</button>}
    </div>
  );
}

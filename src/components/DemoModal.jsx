import Demo from "./Demo.jsx";

export default function DemoModal({ ex, onClose }) {
  if (!ex) return null;
  return (
    <div className="sheet open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel short">
        <div className="row between"><b className="big">{ex.name}</b><button className="link" onClick={onClose}>Close</button></div>
        <div className="scroll">
          <Demo ex={ex} big />
          <p className="mute small">{ex.group} · {ex.equip} · {ex.level}</p>
          <ol>{ex.ins.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </div>
      </div>
    </div>
  );
}

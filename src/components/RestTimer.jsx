import { useEffect, useState } from "react";

let audio;
// Call from a click so the browser allows sound later
export const unlockAudio = () => {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* no audio */ }
};
function beep() {
  if (!audio) return;
  [0, 0.25, 0.5].forEach(t => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.25, audio.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.2);
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + t);
    o.stop(audio.currentTime + t + 0.2);
  });
}

// rest: { end: timestamp ms, total: seconds } or null
export default function RestTimer({ rest, onAdjust, onClose }) {
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    if (!rest) return;
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(t);
  }, [rest]);

  const left = rest ? Math.max(0, Math.ceil((rest.end - nowMs) / 1000)) : 0;
  const finished = rest && left === 0;

  useEffect(() => {
    if (!finished) return;
    beep();
    navigator.vibrate?.([300, 150, 300]);
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rest) return null;
  const pct = Math.min(100, (left / rest.total) * 100);
  return (
    <div className={"rest card" + (finished ? " go" : "")}>
      <div className="fill" style={{ width: pct + "%" }} />
      <div className="row between rel">
        <div><div className="small mute">{finished ? "Rest over" : "Rest"}</div><b className="big">{finished ? "Next set! 💪" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</b></div>
        <div className="row gap">
          {!finished && <><button className="pill" onClick={() => onAdjust(-15)}>−15s</button><button className="pill" onClick={() => onAdjust(15)}>+15s</button></>}
          <button className="btn" onClick={onClose}>{finished ? "OK" : "Skip"}</button>
        </div>
      </div>
    </div>
  );
}

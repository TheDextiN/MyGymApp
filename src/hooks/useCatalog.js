import { useEffect, useMemo, useState } from "react";

// The exercise library (887 exercises from free-exercise-db), loaded from public/exercises.json.
// Returns { exercises, byKey } where byKey maps an exercise key to its details.
export default function useCatalog() {
  const [exercises, setExercises] = useState([]);
  useEffect(() => {
    fetch("/exercises.json").then(r => r.json()).then(list =>
      setExercises(list.map(x => ({ key: x.i, name: x.n, group: x.g, equip: x.e, level: x.l, sets: x.s, reps: x.r, ins: x.t, c: x.c, muscles: x.p || [], muscles2: x.q || [] }))));
  }, []);
  const byKey = useMemo(() => new Map(exercises.map(e => [e.key, e])), [exercises]);
  return { exercises, byKey };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { dayTitle, exercisesDone, dateKey, parseDateKey } from "../shared/workout.js";
import { addExercise, addCustomExercise, removeExercise, setDone, setSets, applyDefaultsToAll } from "../src/lib/plan.js";
import { normalize } from "../src/lib/storage.js";

test("day titles", () => {
  assert.equal(dayTitle([]), "Rest Day");
  assert.equal(dayTitle([{ group: "Chest" }, { group: "Chest" }]), "Chest Day");
  assert.equal(dayTitle([{ group: "Cardio" }, { group: "Core" }, { group: "Core" }]), "Core & Cardio Day");
  assert.equal(dayTitle([{ group: "Arms" }, { group: "Back" }, { group: "Legs" }]), "Full Body Day");
});

test("date keys round-trip", () => {
  assert.equal(dateKey(new Date(2026, 0, 5)), "2026-1-5");
  assert.equal(dateKey(parseDateKey("2026-12-17")), "2026-12-17");
});

test("exercises done counts ticks or logged exercises, whichever is more", () => {
  const data = { done: { k: ["a"] }, logs: { k: { A: [{ d: true }], B: [{ d: true }], C: [{ d: false }] } } };
  assert.equal(exercisesDone(data, "k"), 2);
  assert.equal(exercisesDone(data, "other"), 0);
});

test("adding exercises uses the Settings defaults and skips duplicates", () => {
  let data = normalize({ defaults: { sets: 4, reps: 8 } });
  data = addExercise(data, 0, { key: "Bench", name: "Bench", group: "Chest", sets: 3, reps: 10 });
  data = addExercise(data, 0, { key: "Bench", name: "Bench", group: "Chest", sets: 3, reps: 10 });
  assert.equal(data.plan[0].length, 1);
  assert.equal(data.plan[0][0].sets, 4);
  assert.equal(data.plan[0][0].reps, 8);
  data = addCustomExercise(data, 0, { name: "Sled", sets: 2, reps: 5 });
  data = addCustomExercise(data, 1, { name: "Sled", sets: 2, reps: 5 });
  assert.equal(data.custom.length, 1);
  assert.equal(data.plan[1][0].key, "c:Sled");
  assert.equal(removeExercise(data, 0, data.plan[0][0].uid).plan[0].length, 1);
});

test("ticking exercises on and off", () => {
  let data = normalize({});
  data = setDone(data, "k", "a");
  data = setDone(data, "k", "a", true); // forcing on twice doesn't duplicate
  assert.deepEqual(data.done.k, ["a"]);
  assert.deepEqual(setDone(data, "k", "a").done.k, []);
});

test("logging sets keeps other exercises of the day", () => {
  let data = setSets(normalize({}), "k", "A", [{ d: true }]);
  data = setSets(data, "k", "B", [{ d: false }]);
  assert.deepEqual(Object.keys(data.logs.k), ["A", "B"]);
});

test("apply defaults to all replaces sets, reps and per-exercise weight", () => {
  const data = normalize({ defaults: { sets: 5, reps: 5, w: "" }, plan: { 0: [{ uid: "a", sets: 3, reps: 10, w: "40" }] } });
  assert.deepEqual(applyDefaultsToAll(data).plan[0][0], { uid: "a", sets: 5, reps: 5 });
});

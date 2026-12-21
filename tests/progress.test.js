import { test } from "node:test";
import assert from "node:assert/strict";
import { oneRepMax, exerciseHistory, personalRecords, isNewRecord, workoutDays } from "../src/lib/stats.js";
import { removeLog } from "../src/lib/plan.js";

const logs = {
  "2026-12-1": { Bench: [{ w: "60", r: "10", d: true }, { w: "60", r: "8", d: true }] },
  "2026-12-8": { Bench: [{ w: "65", r: "8", d: true }, { w: "70", r: "1", d: false }], Pushups: [{ r: "20", d: true }] },
};

test("1RM: Epley, single rep is the weight, no weight is 0", () => {
  assert.equal(oneRepMax(60, 10), 80);
  assert.equal(oneRepMax("100", "1"), 100);
  assert.equal(oneRepMax("", 12), 0);
});

test("history: oldest first, only finished sets", () => {
  const h = exerciseHistory(logs, "Bench");
  assert.deepEqual(h.map(s => [s.key, s.top, s.sets.length, s.volume]), [["2026-12-1", 60, 2, 1080], ["2026-12-8", 65, 1, 520]]);
  assert.deepEqual(personalRecords(h), { weight: 65, e1rm: 82.3, volume: 1080, reps: 10, sessions: 2 });
});

test("record: beats every earlier set", () => {
  const today = { ...logs, "2026-12-15": { Bench: [{ w: "70", r: "8", d: true }] } };
  assert.deepEqual(isNewRecord(today, "Bench", "2026-12-15", 0, today["2026-12-15"].Bench[0]), { kind: "w", value: 88.7 });
});

test("record: not when an earlier set was as good, nor on the first session", () => {
  const today = { ...logs, "2026-12-15": { Bench: [{ w: "60", r: "10", d: true }] } };
  assert.equal(isNewRecord(today, "Bench", "2026-12-15", 0, { w: "60", r: "10", d: true }), null);
  assert.equal(isNewRecord({ "2026-12-1": { Squat: [{ w: "100", r: "5", d: true }] } }, "Squat", "2026-12-1", 0, { w: "100", r: "5", d: true }), null);
});

test("record: a second, better set the same day still counts; bodyweight compares reps", () => {
  const day = { ...logs, "2026-12-15": { Bench: [{ w: "70", r: "8", d: true }, { w: "72.5", r: "8", d: true }] } };
  assert.ok(isNewRecord(day, "Bench", "2026-12-15", 1, day["2026-12-15"].Bench[1]));
  const bw = { ...logs, "2026-12-15": { Pushups: [{ r: "25", d: true }] } };
  assert.deepEqual(isNewRecord(bw, "Pushups", "2026-12-15", 0, { r: "25", d: true }), { kind: "r", value: 25 });
});

test("workout days: newest first, ticked-only days kept, totals", () => {
  const days = workoutDays({ logs, done: { "2026-12-10": ["a", "b"], "2026-12-11": [] } });
  assert.deepEqual(days.map(d => [d.key, d.sets, d.ticked]), [["2026-12-10", 0, 2], ["2026-12-8", 2, 0], ["2026-12-1", 2, 0]]);
  assert.equal(days[1].volume, 520);
});

test("removeLog: drops the exercise, and the day once empty", () => {
  const data = removeLog({ logs }, "2026-12-1", "Bench");
  assert.equal(data.logs["2026-12-1"], undefined);
  assert.deepEqual(Object.keys(removeLog({ logs }, "2026-12-8", "Bench").logs["2026-12-8"]), ["Pushups"]);
});

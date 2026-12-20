import { test } from "node:test";
import assert from "node:assert/strict";
import { activity, streaks, nextWeight, lastSession, repRange } from "../src/lib/stats.js";

const ticked = days => ({ done: Object.fromEntries(days.map(d => [d, ["x"]])), logs: {} });
const wed = new Date(2026, 11, 16, 18); // Wednesday 16 Dec 2026
// Weeks starting Monday 30 Nov and Monday 7 Dec, with 3 training days each
const weekA = ["2026-11-30", "2026-12-2", "2026-12-4"], weekB = ["2026-12-7", "2026-12-9", "2026-12-11"];

test("streak: the running week doesn't break it", () => {
  assert.deepEqual(streaks(activity(ticked([...weekA, ...weekB])), 3, wed), { current: 2, best: 2, thisWeek: 0 });
});

test("streak: the running week counts once the goal is met", () => {
  assert.equal(streaks(activity(ticked([...weekA, ...weekB, "2026-12-14", "2026-12-15", "2026-12-16"])), 3, wed).current, 3);
});

test("streak: a missed week resets it, best is kept", () => {
  assert.deepEqual(streaks(activity(ticked([...weekA, "2026-12-7"])), 3, wed), { current: 0, best: 1, thisWeek: 0 });
});

test("streak: works across New Year", () => {
  assert.equal(streaks(activity(ticked(["2026-12-28"])), 1, new Date(2027, 0, 1)).current, 1);
});

test("activity: finished sets count, unfinished sets and empty days don't", () => {
  const days = activity({ done: { "2026-12-14": [] }, logs: { "2026-12-15": { Bench: [{ d: true }] }, "2026-12-16": { Bench: [{ d: false }] } } });
  assert.deepEqual([...days], [["2026-12-15", 1]]);
});

const set = (w, r) => ({ w: String(w), r: String(r), d: true });
const full = w => [set(w, 10), set(w, 10), set(w, 11)];
const bench = { sets: 3, reps: 10, group: "Chest" };
const twoSessions = (a, b) => ({ "2026-12-2": { Bench: a }, "2026-12-9": { Bench: b } });

test("next weight: two full sessions at the same weight", () => {
  assert.deepEqual(nextWeight(twoSessions(full(60), full(60)), "Bench", "2026-12-16", bench), { from: 60, to: 62.5, step: 2.5 });
  assert.equal(nextWeight(twoSessions(full(60), full(60)), "Bench", "2026-12-16", { ...bench, group: "Legs" }).to, 65);
});

test("next weight: no suggestion when not earned", () => {
  const none = (logs, before = "2026-12-16", entry = bench) => assert.equal(nextWeight(logs, "Bench", before, entry), null);
  none(twoSessions(full(60), [set(60, 10), set(60, 10), set(60, 8)]));  // missed reps
  none(twoSessions(full(57.5), full(60)));                               // only one session at 60
  none(twoSessions(full(60), full(60).slice(0, 2)));                     // fewer sets than planned
  none({ "2026-12-9": { Bench: full(60) } });                            // only one session
  none(twoSessions(full(60), full(60)), "2026-12-9");                    // only sessions before the day count
  none(twoSessions(full(0), full(0)));                                   // bodyweight
  none(twoSessions(full(60), full(60)), "2026-12-16", { ...bench, reps: "30 sec" }); // timed
});

test("last session: newest finished sets before the day", () => {
  const logs = { "2026-12-2": { Bench: full(55) }, "2026-12-9": { Bench: full(60) }, "2026-12-12": { Bench: [{ d: false }] } };
  assert.equal(lastSession(logs, "Bench", "2026-12-16").sets[0].w, "60");
  assert.equal(lastSession(logs, "Bench", "2026-12-2"), null);
});

test("rep ranges", () => {
  assert.deepEqual(repRange(10), { low: 10, high: 10, timed: false });
  assert.deepEqual(repRange("8–12 each side"), { low: 8, high: 12, timed: false });
  assert.deepEqual(repRange("30–60 sec"), { low: 30, high: 60, timed: true });
  assert.equal(repRange("max"), null);
});

test("next weight: a rep range needs its top number", () => {
  const entry = { ...bench, reps: "6–10" }, eights = [set(60, 8), set(60, 8), set(60, 8)];
  assert.equal(nextWeight(twoSessions(full(60), full(60)), "Bench", "2026-12-16", entry).to, 62.5);
  assert.equal(nextWeight(twoSessions(eights, eights), "Bench", "2026-12-16", entry), null);
  const planks = [set(5, 60), set(5, 60), set(5, 60)];
  assert.equal(nextWeight(twoSessions(planks, planks), "Bench", "2026-12-16", { ...bench, reps: "30–60 sec" }), null);
});

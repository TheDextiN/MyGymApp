import { test } from "node:test";
import assert from "node:assert/strict";
import { running, startGym, stopGym, updateSession, removeSession, timeByDay, gymStats, compareDay, setTimes, formatDuration, clock } from "../src/lib/gym.js";
import { workoutDays } from "../src/lib/stats.js";
import { cleanState } from "../api/_lib/db.js";

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime(); // December 2026
const MIN = 60000;
// Mon 14 Dec: 60 min, Wed 16: 90 min, last week Mon 7: 40 min
const base = { gym: [{ s: at(7, 18), e: at(7, 18, 40) }, { s: at(14, 18), e: at(14, 19) }, { s: at(16, 17), e: at(16, 18, 30) }], logs: {}, done: {} };

test("start / stop: one running session at a time; stop never ends before the start", () => {
  let d = startGym(base, at(18, 17));
  assert.equal(running(d).s, at(18, 17));
  assert.equal(startGym(d, at(18, 18)), d);
  d = stopGym(d, at(18, 16));
  assert.equal(running(d), null);
  assert.equal(d.gym.at(-1).e, at(18, 17));
});

test("time per day adds sessions on the same day and counts the running one up to now", () => {
  const d = startGym({ gym: [{ s: at(18, 7), e: at(18, 7, 30) }] }, at(18, 17));
  assert.equal(timeByDay(d, at(18, 17, 45)).get("2026-12-18"), 75 * MIN);
});

test("stats: week bars, averages, longest day", () => {
  const st = gymStats(base, at(18, 12)); // Friday 18 Dec
  assert.deepEqual(st.week.map(ms => ms / MIN), [60, 0, 90, 0, 0, 0, 0]);
  assert.equal(st.weekTotal, 150 * MIN);
  assert.equal(st.weekAvg, 75 * MIN);
  assert.equal(st.lastWeekAvg, 40 * MIN);
  assert.equal(st.avg, (40 + 60 + 90) / 3 * MIN);
  assert.deepEqual(st.best, { ms: 90 * MIN, key: "2026-12-16" });
});

test("compare: longest day yet, and difference from the average", () => {
  const d = stopGym(startGym(base, at(18, 17)), at(18, 19));
  assert.deepEqual(compareDay(d, "2026-12-18", 120 * MIN, at(18, 19)), { longest: true, diff: (120 - 190 / 3) * MIN });
  assert.equal(compareDay(d, "2026-12-18", 30 * MIN, at(18, 19)).longest, false);
});

test("edit and delete a session", () => {
  const d = updateSession(base, at(14, 18), { e: at(14, 19, 30) });
  assert.equal(timeByDay(d).get("2026-12-14"), 90 * MIN);
  assert.equal(removeSession(base, at(14, 18)).gym.length, 2);
});

test("set times: first and last finished set of the day", () => {
  const logs = { "2026-12-18": { Bench: [{ d: true, t: at(18, 17, 5) }, { d: true, t: at(18, 17, 40) }, { d: false, t: at(18, 19) }], Squat: [{ d: true }] } };
  assert.deepEqual(setTimes({ logs }, "2026-12-18"), { first: at(18, 17, 5), last: at(18, 17, 40) });
  assert.equal(setTimes({ logs }, "2026-12-17"), null);
});

test("history includes days with only gym time", () => {
  const days = workoutDays(base, at(18, 12));
  assert.deepEqual(days.map(d => [d.key, d.time / MIN]), [["2026-12-16", 90], ["2026-12-14", 60], ["2026-12-7", 40]]);
});

test("formatting", () => {
  assert.equal(formatDuration(65 * MIN), "1h 05m");
  assert.equal(formatDuration(42 * MIN), "42m");
  assert.equal(clock(3909000), "1:05:09");
  assert.equal(clock(309000), "5:09");
});

test("server keeps gym sessions and drops malformed ones", () => {
  const s = cleanState({ plan: {}, done: {}, custom: [], gym: [{ s: 1, e: 2 }, { s: 3, e: null }, { s: "x" }, null, { s: 4, e: 5, extra: 1 }] });
  assert.deepEqual(s.gym, [{ s: 1, e: 2 }, { s: 3, e: null }, { s: 4, e: 5 }]);
});

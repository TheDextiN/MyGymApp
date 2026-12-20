import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import plan from "../src/data/defaultPlan.js";
import { dayTitle } from "../shared/workout.js";
import { repRange } from "../src/lib/stats.js";

const library = new Map(JSON.parse(readFileSync(new URL("../public/exercises.json", import.meta.url), "utf8")).map(x => [x.i, x]));

test("default plan: days", () => {
  assert.deepEqual(Object.values(plan).map(dayTitle),
    ["Chest Day", "Back Day", "Legs Day", "Shoulders & Core Day", "Arms Day", "Rest Day", "Rest Day"]);
  assert.deepEqual(Object.values(plan).map(d => d.length), [4, 6, 9, 8, 8, 0, 0]);
});

test("default plan: every exercise is in the library with a demo, the right group and readable reps", () => {
  for (const e of Object.values(plan).flat()) {
    const x = library.get(e.key);
    assert.ok(x?.c > 0, e.key);
    assert.equal(x.g, e.group, e.key);
    assert.ok(repRange(e.reps), e.key);
  }
});

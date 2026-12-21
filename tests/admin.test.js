import { test } from "node:test";
import assert from "node:assert/strict";

process.env.ADMIN_USERS = " Daksh , coach ";
const { isAdmin, publicUser } = await import("../api/_lib/db.js");

test("admin: listed name with a PIN, any letter case", () => {
  assert.equal(isAdmin({ _id: "daksh", name: "Daksh", pin: { salt: "s", hash: "h" } }), true);
  assert.equal(isAdmin({ _id: "coach", name: "coach", pin: { salt: "s", hash: "h" } }), true);
});

test("admin: not without a PIN, not for other names, not when signed out", () => {
  assert.equal(isAdmin({ _id: "daksh", name: "daksh" }), false);
  assert.equal(isAdmin({ _id: "dakshx", name: "dakshx", pin: {} }), false);
  assert.equal(isAdmin(null), false);
});

test("admin flag reaches the app only for admins", () => {
  assert.deepEqual(publicUser({ _id: "daksh", name: "Daksh", pin: {} }), { username: "Daksh", hasPin: true, admin: true });
  assert.deepEqual(publicUser({ _id: "sam", name: "sam" }), { username: "sam", hasPin: false });
});

// The app's data, and where it is kept on this device.
//
// data = {
//   plan:     { 0..6: [{ uid, key, name, group, sets, reps, w? }] }   weekly plan, 0 = Monday; reps: 10, "6–10", "30–60 sec"
//   done:     { "Y-M-D": [uid, ...] }                                  exercises ticked off per day
//   logs:     { "Y-M-D": { exerciseKey: [{ w?, r?, d, t? }] } }        logged sets (weight, reps, done, time ticked in ms)
//   gym:      [{ s, e }]                                               gym sessions: start / end in ms, e null while running
//   custom:   [{ name, sets, reps }]                                   user-made exercises
//   defaults: { sets, reps, w }                                        starting values for every exercise
//   rest:     90                                                       rest timer, seconds
//   goal:     3                                                        training days per week for the streak
// }
import defaultPlan from "../data/defaultPlan.js";

export const normalize = d => ({ plan: {}, done: {}, custom: [], logs: {}, gym: [], rest: 90, goal: 3, ...d, defaults: { sets: 3, reps: 10, w: "", ...d?.defaults } });
export const defaultData = () => normalize({ plan: structuredClone(defaultPlan) });
export const hasPlan = d => Object.values(d.plan).some(list => list.length);

const read = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch { return null; } };
const write = (store, key, value) => { try { value == null ? store.removeItem(key) : store.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } };

// Device copy, one per username so people sharing a phone don't mix data (no username: "gym-v2")
const deviceKey = username => (username ? `gym-v2:${username.toLowerCase()}` : "gym-v2");
export const loadDevice = username => normalize(read(localStorage, deviceKey(username)) || {});
export const saveDevice = (data, username) => write(localStorage, deviceKey(username), data);

// Guests (server has accounts, but no username chosen): kept only until the browser session ends
export const loadGuest = () => { const d = read(sessionStorage, "gym-guest"); return d ? normalize(d) : null; };
export const saveGuest = data => write(sessionStorage, "gym-guest", data);

// This device's sign-in: { username, token }
export const getSession = () => read(localStorage, "gym-session");
export const setSession = session => write(localStorage, "gym-session", session);

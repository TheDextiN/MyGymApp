import { useEffect, useRef, useState } from "react";
import { normalize, defaultData, hasPlan, loadDevice, saveDevice, loadGuest, saveGuest, getSession, setSession } from "../lib/storage.js";
import * as api from "../lib/api.js";

// Loads and saves the app's data, and handles usernames.
//
// mode:
//   "local"  the server has no database: data is saved on this device only
//   "guest"  the server has accounts but no username is chosen: data is gone when the browser session ends
//   "user"   signed in: saved on this device and synced to the server
// user = { username, hasPin, admin }: admin is true for accounts in the server's ADMIN_USERS that have a PIN
export default function useAppData() {
  const [data, setData] = useState(null);
  const [mode, setMode] = useState("local");
  const [user, setUser] = useState(null); // { username, hasPin } in "user" mode (hasPin is null while offline)
  const saveTimer = useRef();

  // Load: the signed-in user's data from the server; otherwise a guest, or this device's copy
  useEffect(() => {
    (async () => {
      const session = getSession();
      const device = loadDevice(session?.username);
      const fallback = hasPlan(device) ? device : defaultData();
      try {
        const r = await api.loadData();
        if (!r.storage) { setData(fallback); return; } // no database on the server
        setUser({ username: r.username, hasPin: r.hasPin, admin: !!r.admin });
        setMode("user");
        setData(r.state ? normalize(r.state) : fallback);
      } catch (e) {
        if (e.status === 401) { // accounts exist, but nobody is signed in here
          setSession(null);
          setMode("guest");
          setData(loadGuest() || defaultData());
          return;
        }
        // No server (local development) or offline: use the device copy, and keep syncing if signed in
        if (session) { setUser({ username: session.username, hasPin: null }); setMode("user"); }
        setData(fallback);
      }
    })();
  }, []);

  // Save on every change: to the device right away, to the server after a short pause
  useEffect(() => {
    if (!data) return;
    if (mode === "guest") { saveGuest(data); return; }
    saveDevice(data, user?.username);
    if (mode === "user") {
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => api.saveData(data).catch(() => {}), 400);
    }
  }, [data, mode, user]);

  // A guest chose a username (or signed in with a PIN) in Settings
  const signedIn = (account, newData) => {
    saveGuest(null);
    setUser({ username: account.username, hasPin: account.hasPin, admin: !!account.admin });
    setMode("user");
    setData(newData);
  };

  const setPin = async pin => {
    try { await api.setPin(pin); }
    catch (e) { if (e.status === 409) setUser(u => ({ ...u, hasPin: true })); throw e; } // it already had one
    setUser(u => ({ ...u, hasPin: true }));
  };

  // Sign out and continue as a guest
  const switchUser = async () => {
    const warn = user.hasPin ? "" : "\n\nYou haven't set a PIN, so you will NOT be able to get back into this username.";
    if (!confirm(`Sign out of “${user.username}”? You'll continue as a guest.` + warn)) return;
    clearTimeout(saveTimer.current);
    try { await api.saveData(data); await api.signOut(); } catch { /* offline: still sign out on this device */ }
    setSession(null);
    location.reload();
  };

  return { data, setData, mode, user, signedIn, setPin, switchUser };
}

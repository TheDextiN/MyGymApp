# Gym Planner (React + Vercel)

React (Vite) frontend, a small Vercel serverless API (Node) and an optional MongoDB database for multiple users.
Default plan: Mon chest, Tue back, Wed legs, Thu shoulders and abs, Fri arms, Sat and Sun rest (`src/data/defaultPlan.js`).
887 exercises with animated demos from free-exercise-db (Unlicense).

## Run locally
    npm install
    npm run dev      # start the app; without a server the plan is saved on the device
    npm test         # logic tests (streaks, weight suggestions, plan changes)
    npm run build    # production build into dist/

## Deploy on Vercel
1. Push this folder to GitHub and import it in Vercel. Vercel detects Vite automatically; just click Deploy.
2. For multiple users, create a free MongoDB Atlas cluster. In Atlas: Network Access, allow 0.0.0.0/0 (Vercel has no
   fixed IP); Database Access, add a user; Connect, Drivers, copy the connection string. Add it in Vercel as the
   `MONGODB_URI` environment variable (optional: `MONGODB_DB`, default `gym`), then redeploy.
3. Users: without a username the app runs as a guest and the data is deleted when the browser session ends. To save it,
   choose a unique username in Settings (no password; a free one is claimed instantly). To use it on another device,
   set a 4-digit PIN in Settings (once; it can't be changed). 5 wrong PINs lock it for 15 minutes.
4. iPhone: open the URL in Safari, Share, Add to Home Screen.

## Training-day reminders (optional)
Signed-in users can turn on "It's Chest Day 💪" notifications in Settings. They are only sent on days with exercises
planned, at most once a day, and not if the user has already trained that day.
1. Run `npx web-push generate-vapid-keys` once. In Vercel add `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and
   `VAPID_SUBJECT` (`mailto:` plus your email). Keep the private key secret; changing the keys later switches off
   every user's reminders.
2. Add `CRON_SECRET` in Vercel (any long random string), then redeploy.
3. Call `https://<your-app>/api/cron` **every hour** with the header `Authorization: Bearer <CRON_SECRET>`
   (or `?key=<CRON_SECRET>`). For example, use a free cron-job.org job set to "every hour". Vercel's own Cron Jobs also
   work if your plan allows hourly jobs. A user's reminder goes out within 3 hours after their chosen time.
4. iPhone: notifications only work in the app added to the Home Screen (iOS 16.4+).

## Admin section (optional)
Admins see an **🛡️ Admin** button in Settings: every account with its workouts, PIN and devices, and can unlock or
reset a PIN, sign an account out everywhere, or delete it.
1. In the app, claim the username you want (e.g. `daksh`) and **set a PIN** for it. An admin name without a PIN
   gets no admin rights, so nobody can grab a listed name before you protect it.
2. In Vercel add `ADMIN_USERS` = `daksh` (several: `daksh,coach`), then redeploy.
3. Reload the app (or sign in again) to see the button. Admins can't reset, sign out or delete their own account
   from the admin screen.

## Structure
```
src/                    the app (React)
  App.jsx               lays out the screen
  main.jsx, styles.css  entry point and all styles
  hooks/
    useAppData.js       load / save data, guest vs signed-in, sign out
    useCatalog.js       the exercise library from public/exercises.json
  lib/
    storage.js          the shape of the app's data, device storage, sign-in session
    api.js              every call to the server
    plan.js             changes to the plan: add / remove exercises, tick off, log sets
    stats.js            streaks, heatmap, "last time", weight suggestions, records, history
    dates.js            the current week
    gym.js              gym timer: start / stop sessions, time per day, averages, longest day
  components/           screen parts: DayStrip, DayHeader, ExerciseList, SetLogger, WeekChart,
                        Progress, RestTimer, Library, Demo, DemoModal, History (past workouts),
                        ExerciseProgress (records and chart per exercise), GymTimer / GymTime (time at the gym)
    settings/           Settings sheet, AccountSection / AccountForm (username, PIN), Reminders, Admin
  data/defaultPlan.js   the default weekly plan
shared/workout.js       used by both app and server: date keys, "Chest Day" names, exercises done
api/                    serverless functions (Vercel)
  state.js              GET / PUT the signed-in user's data
  user.js               usernames and PINs
  push.js               reminder settings
  cron.js               sends due reminders (call hourly)
  admin.js              admin section: list accounts, view one, unlock / reset PIN, sign out, delete
  _lib/                 helpers, not routes: db.js (MongoDB, sign-in), push.js (Web Push)
public/                 exercise data, icons, manifest, service worker (sw.js)
tests/                  npm test
```

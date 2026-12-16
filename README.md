# Gym Planner (React + Vercel)

React (Vite) frontend, a small Vercel serverless API (Node) and an optional MongoDB database for multiple users.
Default plan: Mon chest, Tue arms, Wed back, Thu legs, Fri shoulders, Sat core and cardio, Sun stretch.
887 exercises with animated demos from free-exercise-db (Unlicense).

## Run locally
    npm install
    npm run dev
Open the URL it prints. Locally the plan is saved on the device (no database needed).

## Deploy on Vercel
1. Push this folder to GitHub and import it in Vercel. Vercel detects Vite automatically; just click Deploy.
2. For multiple users, create a free MongoDB Atlas cluster. In Atlas: Network Access, allow 0.0.0.0/0 (Vercel has no
   fixed IP); Database Access, add a user; Connect, Drivers, copy the connection string. Add it in Vercel as the
   `MONGODB_URI` environment variable (optional: `MONGODB_DB`, default `gym`), then redeploy.
3. Users: without a username the app runs as a guest and the data is deleted when the browser session ends. To save it,
   choose a unique username in Settings (no password; a free one is claimed instantly). To use it on another device,
   set a 4-digit PIN in Settings (once; it can't be changed). 5 wrong PINs lock it for 15 minutes.
4. iPhone: open the URL in Safari, Share, Add to Home Screen.

## Structure
- `src/` React app: `App.jsx` (screen and state), `Library.jsx`, `Demo.jsx`, `DemoModal.jsx`, `store.js`, `defaultPlan.js`
- `api/user.js` usernames and PINs, `api/state.js` GET/PUT the signed-in user's data, `api/_db.js` shared MongoDB helpers
- `public/` exercise data, icons, manifest, service worker

# Gym Planner (React + Vercel)

React (Vite) frontend, a small Vercel serverless API (Node) and an optional Postgres database.
Default plan: Mon chest, Tue arms, Wed back, Thu legs, Fri shoulders, Sat core and cardio, Sun stretch.
887 exercises with animated demos from free-exercise-db (Unlicense).

## Run locally
    npm install
    npm run dev
Open the URL it prints. Locally the plan is saved on the device (no database needed).

## Deploy on Vercel
1. Push this folder to GitHub and import it in Vercel. Vercel detects Vite automatically; just click Deploy.
2. To sync between devices, create a free Postgres database (Neon or Supabase) and add its connection string
   as the `DATABASE_URL` environment variable in Vercel, then redeploy.
3. Optional: set `APP_PASSWORD` so only you can read or change your plan (the app asks once per device).
4. iPhone: open the URL in Safari, Share, Add to Home Screen.

## Structure
- `src/` React app: `App.jsx` (screen and state), `Library.jsx`, `Demo.jsx`, `DemoModal.jsx`, `store.js`, `defaultPlan.js`
- `api/state.js` serverless API (GET/PUT the saved plan)
- `public/` exercise data, icons, manifest, service worker

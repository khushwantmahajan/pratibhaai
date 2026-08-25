# PratibhaAI

**AI-powered mobile platform for democratizing sports talent assessment** — SIH 2025 problem statement **SIH25073** (Ministry of Youth Affairs & Sports), built for Fergusson College (Autonomous), Pune's internal hackathon for SIH 2026.

Point a phone camera at an athlete doing a fitness test. PratibhaAI tracks their pose live, counts reps, scores squat depth, and flags whether the clip looks trustworthy — entirely on the device that recorded it.

## What's real vs. simulated (read this before your demo)

This is an honest MVP, not a mockup. Being specific about what's genuinely working versus simplified for the timeline matters for the "feasibility & viability" slide and for judge questions:

| Piece | Status |
|---|---|
| Live pose tracking (MediaPipe BlazePose, on-device) | **Real.** Runs fully client-side via `@mediapipe/tasks-vision`. |
| Squat rep counting & depth scoring | **Real**, and deliberately rule-based (a knee-angle state machine), not a trained classifier — every score is explainable by one number. See `src/lib/pose.js`. |
| Continuity / "fraud" check | **Real heuristic**, not forensic-grade: tracks how often pose-tracking was lost, and whether the frame ever stops changing (a frozen/looped clip). It is *not* a face-embedding identity check — that's flagged as a "should have" in the strategy doc, not built here. |
| Offline-first | **Real.** Once the pose model has loaded once, the PWA service worker caches it — the whole test flow (camera → tracking → scoring) works with the network off. |
| Data storage | **Client-only.** Athlete profiles and scores are saved to the browser's `localStorage`, not a server database — see "Why no backend" below. |
| Benchmark grades (Beginner/Developing/Intermediate/Advanced) | **Illustrative demo bands only** — not sourced from real SAI/Khelo India norms. Labeled as such on the results screen. See `src/lib/benchmarks.js`. |

## Why no backend (a deliberate change from the original architecture doc)

The strategy playbook's architecture called for a Node/Express + PostgreSQL backend. For this MVP that got replaced with **localStorage on the device** — on purpose, not as a shortcut:

1. **Nothing to provision.** A real Postgres instance needs a hosting account (Neon, Supabase, Render...) that only you can create — I don't have credentials to do that for you, and a demo that depends on a database staying up on hackathon day is a real risk.
2. **It's a stronger story, not a weaker one.** "Offline-first" is one of this project's headline differentiators — a version that needs a live API call to save a score undercuts that pitch. A version that works with the venue Wi-Fi turned off proves it.
3. **It's a straightforward upgrade later.** `src/lib/store.js` is the only file that knows scores live in `localStorage`. Swapping it for `fetch()` calls to a real API is a contained change, not a rewrite — do that once you actually need scores shared *across* devices (e.g. a coach reviewing results a student captured on their own phone).

## Running it locally

```bash
npm install
npm run dev
```

Open the printed `localhost` URL **on a device with a camera** (or grant your laptop's webcam to the browser). Camera access requires `localhost` or HTTPS — both `npm run dev` and a real deployment satisfy that; a plain `http://<lan-ip>` won't.

**Test this for real before the hackathon.** The pose model and its WASM runtime load from public CDNs (`cdn.jsdelivr.net`, `storage.googleapis.com`) the first time the test screen opens — that couldn't be verified end-to-end from inside the sandboxed environment this was built in (its outbound network doesn't reach those hosts), so the very first thing to do after cloning this is run it yourself and confirm the camera preview and skeleton overlay actually come up. It should — this is the standard, documented way to use MediaPipe Tasks Vision in a browser — but "should" isn't "confirmed on your hardware," and you have zero margin to discover a problem live on stage.

## Deploying — GitHub + Vercel

This session doesn't have a connector for your GitHub or Vercel accounts, so here's the fastest path, entirely from your own machine/browser:

1. **Push to GitHub**
   ```bash
   cd pratibhaai
   git init
   git add -A
   git commit -m "PratibhaAI MVP — SIH25073"
   git branch -M main
   git remote add origin https://github.com/<your-username>/pratibhaai.git
   git push -u origin main
   ```
   (Create the empty repo first at github.com/new — don't initialize it with a README, or the push will conflict.)

2. **Deploy on Vercel**
   Go to [vercel.com/new](https://vercel.com/new), import the `pratibhaai` GitHub repo, and click Deploy — Vercel auto-detects Vite and needs no configuration (build command `vite build`, output directory `dist`, both already correct via `vercel.json` included in this repo). You'll have a live HTTPS URL in about a minute, which is required for camera access to work for anyone other than you on localhost.

3. **Every future push to `main` auto-redeploys** — that's Vercel's default Git integration, nothing extra to set up.

## Project structure

```
src/
  lib/
    pose.js         MediaPipe loader, angle math, SquatRepCounter, ContinuityTracker
    benchmarks.js   demo grade bands (clearly labeled as illustrative)
    store.js        localStorage read/write for saved sessions
  components/
    icons.jsx       small dependency-free icon set + Badge
    NavBar.jsx
  pages/
    Home.jsx        landing / pitch
    Assess.jsx       the full test flow: profile → camera → countdown → live scoring → results
    Dashboard.jsx    coach/SAI-style leaderboard over saved sessions
```

## Roadmap (post-hackathon, from the strategy playbook)

- Swap `localStorage` for a real API + Postgres once multi-device sync is needed.
- Add the face-embedding continuity check (identity consistency across the clip), not just frame-freeze detection.
- Multilingual voice guidance during the test.
- A second test type (vertical jump) alongside squats.
- Replace the illustrative benchmark bands with real SAI/Khelo India age-gender norms, once available through a formal data-sharing path.

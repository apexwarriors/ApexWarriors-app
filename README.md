# Apex Warriors 30451 — BioBuzz Companion

Offline-first team app for FTC Team 30451: matches, scouting, field plans, pit/battery
checklist, and practice-log telemetry. Installs to the home screen on iPad, Android and
laptops, and works with no signal after the first visit.

Live site (after first deploy): https://kollurisn.github.io/ApexWarriors-app/

## How data moves at an event
Game manual rule E301 bans team Wi-Fi, hotspots and Bluetooth in the venue, so the app
never needs a network to share:
- **Team Share → Show a QR / Scan a QR**: one scout report or match per code, camera to screen.
- **Team Share → Export / Import**: one file with everything (AirDrop, Drive, USB).
Each device keeps its own copy. Imports add and update; they never delete.

## Practice logs
From the `2026_BioBuzz` folder on the team Mac:

```
python3 ApexWarriors_App/tools/build_log_summary.py logs ApexWarriors_App/tools/log_summary.json
```

Then in the app: **Progress → Import logs → log_summary.json**. Raw `biobuzz_log_*.csv`
files from the Control Hub can also be imported directly. The summary is not committed
to GitHub (see .gitignore), so robot data stays off the public site.

## First-time setup on GitHub (once)
1. On github.com, create a new **public** repository named `apex-warriors-app`
   (free GitHub Pages needs a public repo). Don't add a README.
2. Repo → Settings → Pages → Source: **GitHub Actions**.
3. In GitHub Desktop: File → Add Local Repository → pick this `ApexWarriors_App` folder →
   "create a repository" → Publish to `kollurisn/apex-warriors-app`.
4. The Actions tab shows the deploy; the site is live in about a minute.

Every later change: commit + push in GitHub Desktop → the site updates itself. Devices pick
up the new version the next time they open the app online.

## Run locally
```
npm install
npm run dev
```
Edit `src/ApexWarriors_App.jsx` (main app), `src/ProgressTab.jsx` (logs),
`src/TeamShare.jsx` (QR / file transfer), `src/telemetry.js` (log parsing).

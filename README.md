# Apex Warriors 30451 app

Live: [Apex Warriors App](https://apexwarriors.github.io/ApexWarriors-app)

AI Smart Calibration Lab: [Open Calibration Lab](https://apexwarriors.github.io/ApexWarriors-app/#calibration)

Scouting with a synced pick list, live match schedule, our Michigan and world ranking,
autonomous play animations, pre-match checklist and batteries, and charts from all our robot logs
(with a judge demo). Installs on iPad, phone and laptop and works with no signal.

- **How it works + exercises for the team:** [docs/HOW_OUR_APP_WORKS.md](docs/HOW_OUR_APP_WORKS.md)
- **Turning on team cloud sync (mentor, once):** [docs/SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md)
- **Settings to change for each event:** `src/config/team.js`

## Publish a change
Commit and push in GitHub Desktop. GitHub Actions builds and publishes in about 2 minutes.
Devices get it the next time they open the app with signal (or tap **Update now** if it is open).

## Refresh the robot data
```
python3 tools/analyze_logs.py ../logs public/data/robot-data.json
```
then commit and push. Note: this file is part of the public site.

## Run on a laptop
```
npm install
npm run dev
```

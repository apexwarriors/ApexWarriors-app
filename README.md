# Apex Warriors 30451 app

Live: https://apexwarriors.github.io/ApexWarriors-app

AI Smart Calibration Lab: https://apexwarriors.github.io/ApexWarriors-app/#calibration

## About the project

Apex Warriors 30451 developed a web application to bring competition preparation, scouting, robot data and engineering tools together in one place. The app is designed for use on phones, iPads and laptops, including at competitions with limited internet connectivity.

## Features

| Module | What it does |
| --- | --- |
| Home | Next match and Michigan/world rankings |
| Matches | Live competition schedule |
| Scouting | Scouting reports and a shared pick list |
| Autonomous | Animated autonomous paths |
| Robot | Pre-match checklist and battery tracking |
| Data | Robot log charts and a judging demo |
| AI Smart Calibration Lab | Predicts calibration settings from robot test data |

## AI Smart Calibration Lab

The lab helps FTC teams reduce trial and error when tuning robot mechanisms. Enter measured inputs and successful settings, such as shooting distance and motor RPM, to fit a regression model. The lab visualizes the relationship, recommends a starting setting for a new input and provides a Java equation for adaptation into robot code.

Recommendations must be tested on the physical robot. Prediction error can be estimated through cross-validation when sufficient data is available; a fitted model alone does not establish real-world accuracy.

## How the app is built

- **React and JavaScript:** Main application and interactive screens.
- **Vite and Progressive Web App technology:** Build, installation and offline support for the main app.
- **Google Firestore:** Optional team cloud synchronization for scouting and pit data.
- **Python:** Processing robot logs into summarized data for charts.
- **HTML, CSS and JavaScript:** Standalone calibration tool integrated into the app.
- **GitHub Actions and Pages:** Automated builds and website publishing.

## Documentation and team learning

- **How it works + exercises for the team:** [docs/HOW_OUR_APP_WORKS.md](docs/HOW_OUR_APP_WORKS.md)
- **Turning on team cloud sync (mentor, once):** [docs/SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md)
- **Team settings:** `src/config/team.js` (the event is picked automatically from our FTCScout event list)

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

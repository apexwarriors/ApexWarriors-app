# How our app works (Apex Warriors 30451)

Our app is a **web app** that installs on iPads, phones and laptops and works with **no signal**.
It is written in **JavaScript** with a library called **React**. If you know our robot Java code,
a lot will look familiar: `if`, `for`, functions, `{ }` blocks, `//` comments.

| Robot code (Java) | App code (JavaScript + React) |
|---|---|
| An OpMode is one program the driver picks | A **screen** is one tab the user picks |
| `ShooterConfig.java` holds numbers we tune | `src/config/team.js` holds settings we change |
| `telemetry.addData(...)` shows values | the JSX inside `return ( ... )` draws the screen |
| Android Studio **Build** then deploy to the Control Hub | GitHub Desktop **Commit + Push**, GitHub builds and publishes the site |

## Where things are

```
src/
  config/team.js        Team number, event code, colours. START HERE.
  config/firebase.js    Cloud sync settings (a mentor fills these in once)
  App.jsx               The frame: header, update bar, the six tabs
  screens/              One file per tab:
    HomeScreen.jsx        next match + our rankings
    MatchesScreen.jsx     live schedule + event picker
    ScoutScreen.jsx       scouting form, reports, pick list
    AutonScreen.jsx       autonomous play animations
    RobotScreen.jsx       pre-match checklist, batteries
    DataScreen.jsx        charts from our robot logs + judge demo
  components/           Building blocks used by many screens (buttons, the field drawing, QR)
  lib/                  The "engine": sync, schedule, rankings, scoring points, updates
  auton/autonData.js    Autonomous paths (copied from the robot's Pedro Pathing code)
public/data/robot-data.json   All our robot logs, summarised (made by tools/analyze_logs.py)
tools/analyze_logs.py         Turns the robot's log files into robot-data.json
```

## The three big ideas

**1. Works without signal.** The first time a device opens the app with signal, it saves the app
on the device (a "service worker" does this). After that the app opens even in a gym with no
signal. Rule E301 bans our own Wi-Fi and Bluetooth at events, so this matters.

**2. Always up to date.** When a device opens the app **with signal**, it asks the internet for
the newest version first. If someone published a change while the app was already open, a yellow
**"A newer version is ready - Update now"** bar appears. The app never reloads by itself, so a
half-filled scouting form is never lost. The version (date and time) is shown under the team name.

**3. Team sync.** Scouting reports, the pick list, the checklist and batteries are saved in
Google Firestore under our private **team join code**. Each device keeps a copy, so it works
offline and sends its changes when it gets signal again. The dot in the header tells you:
green = synced, yellow = offline or still sending, grey = this device only.

## How a change gets to everyone
1. Edit a file (VS Code, or any text editor).
2. Try it on your laptop: in Terminal, `npm install` once, then `npm run dev`, and open the
   address it prints. Changes appear as soon as you save.
3. GitHub Desktop: write a summary, **Commit to main**, **Push origin**.
4. On github.com > **Actions**, wait for the green check (about 2 minutes).
5. Every device gets the new version the next time it opens the app with signal.

## Exercises

### Exercise 1: change the pre-match checklist (5 minutes)
Open `src/screens/RobotScreen.jsx`, find `const CHECKLIST = [`. Add a line, for example
`'Bumper numbers showing our alliance colour',`. Save, check it with `npm run dev`, publish.

### Exercise 2: add something to scout (15 minutes)
Say we want to record whether a robot **can pick up nectar**.
1. `src/lib/scoring.js`: in `EMPTY_REPORT` add `pickNectar: false,`
2. `src/screens/ScoutScreen.jsx`: in the "How did they play?" card, copy one `<Toggle ... />`
   line and change it to `<Toggle label="Picks up nectar" on={r.pickNectar} onChange={set('pickNectar')} />`
3. Save and test: make a report, look at it in Reports.

### Exercise 3: get ready for a new event (2 minutes)
Nothing to type! Once we sign up for an event, FTCScout lists it and the app picks it by itself
on event day (Matches tab, Event: **Automatic**). To look at a different event, choose it from
the same list. The code that does this is in `src/lib/events.js`.

## Refreshing the robot data
After practice, copy the robot's logs into `2026_BioBuzz/logs/` as usual, then from the app folder:
```
python3 tools/analyze_logs.py ../logs public/data/robot-data.json
```
Commit and push. The Data tab updates on every device.

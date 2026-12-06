# Turning on team cloud sync (one time, about 10 minutes)

Until this is done, the app works fine but each device keeps its own scouting data
(sharing by QR code or backup file). After this, scouting, the pick list, the checklist
and batteries sync between all team devices whenever they have signal.

Cost: free. Google's free plan (Spark) allows 50,000 reads and 20,000 writes per day.
A whole competition day for our team uses a few thousand at most.

## 1. Create the Firebase project
1. Go to **https://console.firebase.google.com** and sign in with a Google account the
   team controls (not a student's personal account).
2. Click **Create a project** (or **Add project**). Name: `apex-warriors-30451`.
3. Google Analytics: **turn it off** (not needed). Click **Create project**, then **Continue**.

## 2. Create the database
1. Left menu: **Build > Firestore Database > Create database**.
2. Location: **nam5 (United States)**. Click **Next**.
3. Choose **Start in production mode**. Click **Create**.
4. Open the **Rules** tab. Delete everything there and paste the contents of
   `docs/firestore.rules` from this repository. Click **Publish**.

## 3. Register the web app and copy its settings
1. Click the **gear icon > Project settings**. Under **Your apps**, click the **</>** (Web) icon.
2. App nickname: `Apex app`. Leave "Firebase Hosting" unticked. Click **Register app**.
3. You will see a block like this:
   ```
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "apex-warriors-30451.firebaseapp.com",
     projectId: "apex-warriors-30451",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
4. Open `src/config/firebase.js` in this repository and paste each value between the quotes.
   (These values are not secret; every Firebase web app has them in its code. The team join
   code and the rules above are what protect our data.)
5. Commit and push in GitHub Desktop. The site rebuilds in about 2 minutes.

## 4. Start the team space (on one device)
1. Open the app, tap **Team share**.
2. Open **"First device on the team? Create the team space"** and tap **Create team space**.
3. A QR code and a code like `apex-7KQ2-M9XD-R4TP` appear. Write the code somewhere safe
   (mentor notes). Anyone with this code can see and change our scouting data.

## 5. Every other device
**Team share > Scan team code**, point the camera at the QR on a device that has joined.
The header then shows a green dot and **Synced**.

## If something goes wrong
- Header says **Sync problem**: tap it to see the message. Most often the rules were not
  published (step 2.4) or a value in `src/config/firebase.js` has a typo.
- To stop syncing on one device: **Team share > Leave team sync on this device**.
  Its data stays in the cloud for everyone else.

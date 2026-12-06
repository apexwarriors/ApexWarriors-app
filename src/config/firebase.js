// ============================================================================
// CLOUD SYNC SETTINGS (Google Firebase)
// Paste the "firebaseConfig" values from the Firebase console here (see docs/SETUP_FIREBASE.md).
// While apiKey is empty, the app works in "this device only" mode (no cloud sync).
// These values are not secrets: every web app that uses Firebase has them in its code.
// Our data is protected by the team join code + the security rules in docs/firestore.rules.
// ============================================================================
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};

// Only for testing on a laptop with the Firebase emulator. Leave false.
export const USE_EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR === '1';

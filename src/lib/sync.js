// ============================================================================
// DATA + CLOUD SYNC
//
// Screens never talk to the cloud directly. They use two hooks:
//   const [reports, { add, update, remove }] = useList('scouting');   // many items
//   const [checklist, setChecklist] = useDoc('checklist', {...});     // one object
//
// Where the data lives:
//   - "This device only" mode: in the browser on this device (localStorage).
//   - "Team sync" mode: Google Firestore under spaces/<team join code>/...
//     Firestore keeps a copy on the device, so it works offline and sends the
//     changes when the device has signal again.
// ============================================================================
import { useEffect, useState, useSyncExternalStore } from 'react';
import { firebaseConfig, USE_EMULATOR } from '../config/firebase.js';

export const CLOUD_READY = !!firebaseConfig.apiKey || USE_EMULATOR;
const LS = 'apex_v2_';
const CODE_KEY = LS + 'space_code';

// ---------- the team join code ----------
export function getSpaceCode() {
  try { return localStorage.getItem(CODE_KEY) || ''; } catch { return ''; }
}
export function newSpaceCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O/1/I to avoid typos
  const pick = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => abc[b % abc.length]).join('');
  return `apex-${pick()}-${pick()}-${pick()}`;
}
export const isValidCode = (c) => /^apex-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(String(c || '').trim());

// ---------- tiny event bus so every screen re-renders when data changes ----------
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
let version = 0;
const bump = () => { version++; emit(); };
const useBus = () => useSyncExternalStore(subscribe, () => version);

// ---------- sync status shown in the header ----------
const status = { mode: 'local', state: 'idle', code: '', error: '' };
export function useSyncStatus() { useBus(); return { ...status }; }
const setStatus = (p) => { Object.assign(status, p); bump(); };

// ---------- local storage helpers ----------
export const lsGet = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch { return d; } };
export const lsSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch { /* full */ } };

// ---------- Firestore (loaded only when needed) ----------
let fs = null;      // { db, api }
async function cloud() {
  if (fs) return fs;
  const { initializeApp } = await import('firebase/app');
  const api = await import('firebase/firestore');
  const app = initializeApp(USE_EMULATOR ? { apiKey: 'demo', projectId: 'demo-apex' } : firebaseConfig);
  let db;
  try {
    db = api.initializeFirestore(app, { localCache: api.persistentLocalCache({ tabManager: api.persistentMultipleTabManager() }) });
  } catch {
    db = api.getFirestore(app);
  }
  if (USE_EMULATOR) api.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  fs = { db, api };
  return fs;
}

// Live copies of cloud data, filled by Firestore listeners
const cloudLists = {};    // name -> array
const cloudDocs = {};     // name -> object
const unsubs = [];
let pending = 0;

function stopCloud() { unsubs.splice(0).forEach((u) => u()); }

async function startCloud(code) {
  stopCloud();
  setStatus({ mode: 'cloud', code, state: 'connecting', error: '' });
  try {
    const { db, api } = await cloud();
    for (const name of LIST_NAMES) {
      const q = api.collection(db, 'spaces', code, name);
      unsubs.push(api.onSnapshot(q, { includeMetadataChanges: true }, (snap) => {
        cloudLists[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setStatus({ state: snap.metadata.hasPendingWrites ? 'waiting' : snap.metadata.fromCache ? 'offline' : 'synced' });
      }, (e) => setStatus({ state: 'error', error: e.message })));
    }
    for (const name of DOC_NAMES) {
      const ref = api.doc(db, 'spaces', code, 'docs', name);
      unsubs.push(api.onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
        cloudDocs[name] = snap.exists() ? snap.data().value : undefined;
        bump();
      }, (e) => setStatus({ state: 'error', error: e.message })));
    }
  } catch (e) {
    setStatus({ state: 'error', error: e.message || 'Could not start cloud sync' });
  }
}

// Every synced list / doc must be named here (so the listeners start for it)
export const LIST_NAMES = ['scouting', 'matchNotes'];
export const DOC_NAMES = ['picklist', 'checklist', 'batteries'];

// Called once at app start
export function initSync() {
  const code = getSpaceCode();
  if (CLOUD_READY && isValidCode(code)) startCloud(code);
  else setStatus({ mode: 'local', code: '', state: 'idle' });
}

// Join a team space. Anything this device stored locally is copied up once.
export async function joinSpace(code) {
  code = String(code).trim();
  if (!isValidCode(code)) throw new Error('That is not a team join code (looks like apex-XXXX-XXXX-XXXX).');
  if (!CLOUD_READY) throw new Error('Cloud sync is not set up yet (see docs/SETUP_FIREBASE.md).');
  localStorage.setItem(CODE_KEY, code);
  await startCloud(code);
  const { db, api } = await cloud();
  for (const name of LIST_NAMES) {
    for (const item of lsGet('list_' + name, [])) {
      await api.setDoc(api.doc(db, 'spaces', code, name, item.id), stripId(item), { merge: true });
    }
  }
  for (const name of DOC_NAMES) {
    const v = lsGet('doc_' + name, undefined);
    if (v !== undefined && cloudDocs[name] === undefined) {
      await api.setDoc(api.doc(db, 'spaces', code, 'docs', name), { value: v });
    }
  }
}
export function leaveSpace() {
  localStorage.removeItem(CODE_KEY);
  stopCloud();
  setStatus({ mode: 'local', code: '', state: 'idle' });
}

const stripId = ({ id, ...rest }) => rest;
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// ---------- write helpers that work in both modes ----------
async function cloudWrite(fn) {
  pending++; setStatus({ state: 'waiting' });
  try { await fn(); } catch (e) { setStatus({ state: 'error', error: e.message }); } finally { pending--; }
}

// ---------- the two hooks screens use ----------
export function useList(name) {
  useBus();
  const cloudOn = status.mode === 'cloud';
  const items = (cloudOn ? cloudLists[name] : lsGet('list_' + name, [])) || [];
  const sorted = [...items].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const add = (obj) => {
    const item = { ...obj, id: newId(), createdAt: Date.now() };
    if (status.mode === 'cloud') {
      cloudLists[name] = [...(cloudLists[name] || []), item]; bump();   // show at once
      cloud().then(({ db, api }) => cloudWrite(() => api.setDoc(api.doc(db, 'spaces', status.code, name, item.id), stripId(item))));
    } else { lsSet('list_' + name, [...lsGet('list_' + name, []), item]); bump(); }
    return item;
  };
  const update = (id, patch) => {
    if (status.mode === 'cloud') {
      cloud().then(({ db, api }) => cloudWrite(() => api.setDoc(api.doc(db, 'spaces', status.code, name, id), patch, { merge: true })));
    } else { lsSet('list_' + name, lsGet('list_' + name, []).map((x) => (x.id === id ? { ...x, ...patch } : x))); bump(); }
  };
  const remove = (id) => {
    if (status.mode === 'cloud') {
      cloudLists[name] = (cloudLists[name] || []).filter((x) => x.id !== id); bump();
      cloud().then(({ db, api }) => cloudWrite(() => api.deleteDoc(api.doc(db, 'spaces', status.code, name, id))));
    } else { lsSet('list_' + name, lsGet('list_' + name, []).filter((x) => x.id !== id)); bump(); }
  };
  // Used by QR / file import: adds items that are not there yet (same id = same report)
  const merge = (incoming) => {
    const have = new Set(items.map((x) => x.id));
    let n = 0;
    for (const it of incoming) {
      if (!it?.id || have.has(it.id)) continue;
      n++;
      if (status.mode === 'cloud') cloud().then(({ db, api }) => cloudWrite(() => api.setDoc(api.doc(db, 'spaces', status.code, name, it.id), stripId(it))));
      else lsSet('list_' + name, [...lsGet('list_' + name, []), it]);
    }
    bump();
    return n;
  };
  return [sorted, { add, update, remove, merge }];
}

export function useDoc(name, fallback) {
  useBus();
  const cloudOn = status.mode === 'cloud';
  const raw = cloudOn ? cloudDocs[name] : lsGet('doc_' + name, undefined);
  const value = raw === undefined ? fallback : raw;
  const set = (next) => {
    const v = typeof next === 'function' ? next(value) : next;
    if (status.mode === 'cloud') {
      cloudDocs[name] = v; bump();
      cloud().then(({ db, api }) => cloudWrite(() => api.setDoc(api.doc(db, 'spaces', status.code, 'docs', name), { value: v })));
    } else { lsSet('doc_' + name, v); bump(); }
  };
  return [value, set];
}

// Simple per-device setting (not synced), e.g. the event code this device is looking at
export function useLocalSetting(key, fallback) {
  const [v, setV] = useState(() => lsGet('setting_' + key, fallback));
  useEffect(() => { lsSet('setting_' + key, v); }, [key, v]);
  return [v, setV];
}

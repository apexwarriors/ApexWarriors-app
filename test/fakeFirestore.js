// TEST ONLY: a stand-in for 'firebase/firestore' that talks to a tiny local server
// (test/fake_server.py). Lets automated tests check our sync code: two devices,
// offline queue, pending writes. Never used in the real app build.
const SERVER = 'http://localhost:8766';
const QKEY = 'fake_fs_queue';
const queue = () => JSON.parse(localStorage.getItem(QKEY) || '[]');
const saveQ = (q) => localStorage.setItem(QKEY, JSON.stringify(q));
let serverCache = JSON.parse(localStorage.getItem('fake_fs_cache') || '{}');   // path -> data (last seen)
let online = false;
const subs = new Set();

export const initializeFirestore = () => ({});
export const getFirestore = () => ({});
export const persistentLocalCache = () => ({});
export const persistentMultipleTabManager = () => ({});
export const connectFirestoreEmulator = () => {};
export const collection = (db, ...segs) => ({ type: 'col', path: segs.join('/') });
export const doc = (db, ...segs) => ({ type: 'doc', path: segs.join('/') });

function view() {   // server data + my unsent writes
  const v = { ...serverCache };
  for (const w of queue()) {
    if (w.op === 'del') delete v[w.path];
    else v[w.path] = w.merge ? { ...(v[w.path] || {}), ...w.data } : w.data;
  }
  return v;
}
function notify() { subs.forEach((s) => s()); }

async function flush() {
  let q = queue();
  while (q.length) {
    const w = q[0];
    try {
      const r = await fetch(`${SERVER}/doc?path=${encodeURIComponent(w.path)}&merge=${w.merge ? 1 : 0}`,
        { method: w.op === 'del' ? 'DELETE' : 'PUT', body: w.op === 'del' ? undefined : JSON.stringify(w.data) });
      if (!r.ok) throw new Error();
    } catch { online = false; return; }
    q = queue().slice(1); saveQ(q);
  }
}
async function poll() {
  await flush();
  try {
    const r = await fetch(`${SERVER}/all`);
    serverCache = await r.json(); online = true;
    localStorage.setItem('fake_fs_cache', JSON.stringify(serverCache));
  } catch { online = false; }
  notify();
}
setInterval(poll, 400);

export function setDoc(ref, data, opts = {}) {
  saveQ([...queue(), { op: 'set', path: ref.path, data, merge: !!opts.merge }]);
  notify(); flush();
  return Promise.resolve();
}
export function deleteDoc(ref) {
  saveQ([...queue(), { op: 'del', path: ref.path }]);
  notify(); flush();
  return Promise.resolve();
}
export function onSnapshot(ref, opts, next) {
  const fire = () => {
    const v = view();
    const pend = queue().some((w) => w.path.startsWith(ref.path));
    const metadata = { hasPendingWrites: pend, fromCache: !online };
    if (ref.type === 'col') {
      const pre = ref.path + '/';
      const docs = Object.keys(v).filter((p) => p.startsWith(pre) && !p.slice(pre.length).includes('/'))
        .map((p) => ({ id: p.slice(pre.length), data: () => v[p] }));
      next({ docs, metadata });
    } else {
      next({ exists: () => ref.path in v, data: () => v[ref.path], metadata });
    }
  };
  subs.add(fire); fire();
  return () => subs.delete(fire);
}

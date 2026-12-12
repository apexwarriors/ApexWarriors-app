// ============================================================================
// FTCScout (ftcscout.org): free public data copied from FIRST. No password needed.
// Every request: try the internet for up to 10 s; on success save a copy on this device;
// on failure use the saved copy (and say how old it is).
// ============================================================================
import { SEASON, REGION, TEAM } from '../config/team.js';

const API = 'https://api.ftcscout.org/rest/v1';
const KEY = 'apex_v2_cache_';

export async function getJson(path, { timeoutMs = 10000 } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(API + path, { signal: ctl.signal, cache: 'no-store' });
    if (res.status === 404) return { ok: false, notFound: true };
    if (!res.ok) throw new Error(`FTCScout error ${res.status}`);
    const data = await res.json();
    try { localStorage.setItem(KEY + path, JSON.stringify({ at: Date.now(), data })); } catch { /* full */ }
    return { ok: true, data, at: Date.now(), live: true };
  } catch (e) {
    const saved = readSaved(path);
    if (saved) return { ok: true, data: saved.data, at: saved.at, live: false };
    return { ok: false, error: e.name === 'AbortError' ? 'FTCScout did not answer in 10 s' : 'No signal and nothing saved yet' };
  } finally {
    clearTimeout(t);
  }
}

// FTCScout's GraphQL service: used only for things the simple service does not have (team names).
// Same rules: try the internet, save a copy, fall back to the saved copy.
export async function getGraph(saveAs, query, variables, { timeoutMs = 10000 } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch('https://api.ftcscout.org/graphql', {
      method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables })
    });
    if (!res.ok) throw new Error(`FTCScout error ${res.status}`);
    const json = await res.json();
    if (json.errors) throw new Error(json.errors[0]?.message || 'FTCScout error');
    try { localStorage.setItem(KEY + saveAs, JSON.stringify({ at: Date.now(), data: json.data })); } catch { /* full */ }
    return { ok: true, data: json.data, at: Date.now(), live: true };
  } catch (e) {
    const saved = readSaved(saveAs);
    if (saved) return { ok: true, data: saved.data, at: saved.at, live: false };
    return { ok: false, error: e.name === 'AbortError' ? 'FTCScout did not answer in 10 s' : 'No signal and nothing saved yet' };
  } finally {
    clearTimeout(t);
  }
}

export function readSaved(path) {
  try { const v = localStorage.getItem(KEY + path); return v ? JSON.parse(v) : null; } catch { return null; }
}

export const paths = {
  matches: (event) => `/events/${SEASON}/${event}/matches`,
  eventTeams: (event) => `/events/${SEASON}/${event}/teams`,
  quickStatsWorld: (team = TEAM.number) => `/teams/${team}/quick-stats?season=${SEASON}`,
  quickStatsRegion: (team = TEAM.number) => `/teams/${team}/quick-stats?season=${SEASON}&region=${REGION}`,
  teamEvents: (team = TEAM.number) => `/teams/${team}/events/${SEASON}`
};

export function ageText(at) {
  if (!at) return '';
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

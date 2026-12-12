// ============================================================================
// EVENTS: which event the app is showing.
// FTCScout knows every event a team is signed up for. We save that list on the device,
// so the picker works with no signal too.
// "Automatic" means: the event happening today, or else the next one coming up,
// or else the most recent one. It changes by itself as the season goes on.
// ============================================================================
import { useEffect, useState } from 'react';
import { TEAM, EVENT, SEASON } from '../config/team.js';
import { getJson } from './ftcscout.js';
import { lsGet, lsSet } from './sync.js';

const day = (s) => (s ? String(s).slice(0, 10) : '');

export function todayText() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 'now' | 'upcoming' | 'past' | 'unknown'
export function statusOf(e, t = todayText()) {
  if (!e || !e.start) return 'unknown';
  if (t < e.start) return 'upcoming';
  if (t > (e.end || e.start)) return 'past';
  return 'now';
}

export function pickActive(list, t = todayText()) {
  // More than one event today (a championship and its divisions)? Our matches are in the division.
  const today = list.filter((e) => statusOf(e, t) === 'now');
  if (today.length) return (today.find((e) => /division/i.test(e.name)) || today[today.length - 1]).code;
  const soon = list.filter((e) => statusOf(e, t) === 'upcoming').sort((a, b) => a.start.localeCompare(b.start));
  if (soon.length) {
    const first = soon.filter((e) => e.start === soon[0].start);
    return (first.find((e) => /division/i.test(e.name)) || first[0]).code;
  }
  const last = list.filter((e) => statusOf(e, t) === 'past').sort((a, b) => b.start.localeCompare(a.start))[0];
  return last ? last.code : '';
}

export function dateText(e) {
  if (!e || !e.start) return '';
  const f = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return e.end && e.end !== e.start ? `${f(e.start)} to ${f(e.end)}` : f(e.start);
}

// Ask FTCScout for a team's events this season (names and dates too)
export async function fetchTeamEvents(team) {
  if (!team) return { ok: false, error: 'No team number yet', list: [] };
  const r = await getJson(`/teams/${team}/events/${SEASON}`);
  if (!r.ok) return { ok: false, error: r.error || 'FTCScout could not find this team', list: [] };
  const codes = [...new Set((r.data || []).map((p) => p.eventCode || (p.event && p.event.code)).filter(Boolean))];
  const details = await Promise.all(codes.map((c) => getJson(`/events/${SEASON}/${c}`).then((d) => (d.ok ? d.data : { code: c }))));
  const list = details
    .map((d) => ({
      code: d.code,
      name: d.name || d.code,
      start: day(d.start),
      end: day(d.end),
      place: [d.city, d.stateProv || d.state].filter(Boolean).join(', ')
    }))
    .sort((a, b) => (a.start || '9').localeCompare(b.start || '9'));
  return { ok: true, list, live: r.live };
}

// ---- one shared "current event" for the whole app ----
const store = {
  list: lsGet('teamEvents', []),
  mode: lsGet('setting_eventMode', 'auto'),   // 'auto' or 'pick'
  pick: lsGet('setting_event', EVENT.code),
  loading: false,
  error: ''
};
const subs = new Set();
const emit = () => subs.forEach((f) => f({ ...store }));

function codeFor(s) {
  if (s.mode === 'auto') {
    const a = pickActive(s.list);
    if (a) return a;
  }
  return s.pick || EVENT.code || '';
}

export async function refreshEvents() {
  if (!TEAM.number) return;
  store.loading = true; emit();
  const r = await fetchTeamEvents(TEAM.number);
  store.loading = false;
  if (r.ok) { store.list = r.list; store.error = ''; lsSet('teamEvents', r.list); }
  else store.error = r.error;
  emit();
}

// code = 'auto' for automatic, or an event code
export function chooseEvent(code) {
  if (code === 'auto') store.mode = 'auto';
  else { store.mode = 'pick'; store.pick = String(code).trim().toUpperCase(); lsSet('setting_event', store.pick); }
  lsSet('setting_eventMode', store.mode);
  emit();
}

let started = false;
export function useEvent() {
  const [s, setS] = useState(() => ({ ...store }));
  useEffect(() => {
    subs.add(setS);
    if (!started) { started = true; refreshEvents(); }
    return () => subs.delete(setS);
  }, []);
  const code = codeFor(s);
  const event = s.list.find((e) => e.code === code) || { code, name: code };
  return { ...s, code, event, autoCode: pickActive(s.list) };
}

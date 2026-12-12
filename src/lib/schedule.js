// ============================================================================
// MATCH SCHEDULE: live from FTCScout, refreshed when the app opens, when it comes back
// to the screen, and every minute while open.
// ============================================================================
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TEAM } from '../config/team.js';
import { getJson, paths, readSaved } from './ftcscout.js';

// The parts of an alliance's score that matter for ranking (manual Table 10-2 and 13-1)
const detail = (s) => (s ? {
  np: s.totalPointsNp ?? null, auto: s.autoPoints ?? null, tips: s.tips ?? null,
  swarm: !!s.swarmRp, poll1: !!s.pollinator1Rp, poll2: !!s.pollinator2Rp
} : null);

// Turns FTCScout's match list into simple rows
export function normalize(raw) {
  const list = Array.isArray(raw) ? raw : raw?.matches || [];
  return list.map((m) => {
    const level = m.tournamentLevel || 'Quals';
    const teams = (m.teams || []).map((t) => ({
      n: t.teamNumber,
      a: String(t.alliance || t.station || '').toLowerCase().startsWith('b') ? 'Blue' : 'Red'
    }));
    const sc = m.scores || {};
    const short = /qual/i.test(level) ? 'Q' : /semi/i.test(level) ? 'SF' : /^final/i.test(level) ? 'F' : 'P';
    const red = sc.red?.totalPoints ?? null, blue = sc.blue?.totalPoints ?? null;
    // FTCScout gives the match number as "id": quals 1, 2, 3...; playoffs 20000 + series x 1000 + game (23001 = series 3, game 1)
    const num = m.matchNum ?? (m.id < 10000 ? m.id : m.id % 1000);
    const playoff = short !== 'Q';
    return {
      key: `${short}${m.series || 0}-${num}`,
      num, playoff,
      label: !playoff ? `Match ${num}` : `Playoff ${m.series || num}${m.series && num > 1 ? ' game ' + num : ''}`,
      order: (playoff ? 1000 : 0) + (m.series || 0) * 50 + (num || 0),
      time: m.actualStartTime || m.scheduledStartTime || null,
      played: m.hasBeenPlayed ?? (red !== null && blue !== null),
      red: teams.filter((t) => t.a === 'Red').map((t) => t.n),
      blue: teams.filter((t) => t.a === 'Blue').map((t) => t.n),
      redScore: red,
      blueScore: blue,
      red_: detail(sc.red), blue_: detail(sc.blue),
      surrogates: (m.teams || []).filter((t) => t.surrogate).map((t) => t.teamNumber)
    };
  }).sort((a, b) => a.order - b.order);
}

export const ourAlliance = (m) => (m.red.includes(TEAM.number) ? 'Red' : m.blue.includes(TEAM.number) ? 'Blue' : null);

export function useSchedule(eventCode) {
  const path = paths.matches(eventCode);
  const saved = readSaved(path);
  const [state, setState] = useState(() => ({
    matches: saved ? normalize(saved.data) : [], at: saved?.at || null, live: false, busy: false, message: '', changed: false
  }));

  const refresh = useCallback(async () => {
    if (!eventCode) return;
    setState((s) => ({ ...s, busy: true }));
    const r = await getJson(path);
    setState((s) => {
      if (!r.ok) return { ...s, busy: false, message: r.notFound ? 'FTCScout does not have this event yet.' : r.error };
      const matches = normalize(r.data);
      const sig = (a) => JSON.stringify(a.map((m) => [m.key, m.time, m.red, m.blue, m.redScore, m.blueScore]));
      const changed = s.matches.length > 0 && sig(s.matches) !== sig(matches);
      return {
        matches, at: r.at, live: r.live, busy: false, changed,
        message: !r.live ? 'No signal: showing the saved schedule.' : matches.length ? '' : 'No matches posted yet.'
      };
    });
  }, [eventCode, path]);

  useEffect(() => {
    refresh();
    const onVis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', refresh);
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), 60000);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', refresh); clearInterval(id); };
  }, [refresh]);

  const ours = useMemo(() => state.matches.filter((m) => ourAlliance(m)), [state.matches]);
  const next = ours.find((m) => !m.played) || null;
  const teams = useMemo(() => [...new Set(state.matches.flatMap((m) => [...m.red, ...m.blue]))].sort((a, b) => a - b), [state.matches]);
  return { ...state, ours, next, teams, refresh };
}

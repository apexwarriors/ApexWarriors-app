// ============================================================================
// TEAM STATS AT THIS EVENT: rank, record and OPR for every team (from FTCScout).
// OPR = "offensive power rating": about how many points a team adds to its alliance.
// Saved on the device like the schedule, so it still shows with no signal.
// ============================================================================
import { useCallback, useEffect, useState } from 'react';
import { SEASON } from '../config/team.js';
import { getJson, getGraph, paths, readSaved } from './ftcscout.js';

const r1 = (x) => (typeof x === 'number' ? Math.round(x * 10) / 10 : null);

function toMap(raw) {
  const map = {};
  for (const p of Array.isArray(raw) ? raw : []) {
    const s = p.stats;
    map[p.teamNumber] = s ? {
      rank: s.rank, rp: s.rp, wins: s.wins, losses: s.losses, ties: s.ties, played: s.qualMatchesPlayed || 0,
      opr: r1(s.opr?.totalPointsNp), oprAuto: r1(s.opr?.autoPoints), oprDc: r1(s.opr?.dcPoints),
      avg: r1(s.avg?.totalPointsNp), tips: r1(s.avg?.tips),
      tb1: s.tb1 ?? null, tb2: s.tb2 ?? null,
      swarmRate: s.avg?.swarmRp ?? null, poll1Rate: s.avg?.pollinator1Rp ?? null, poll2Rate: s.avg?.pollinator2Rp ?? null
    } : { played: 0 };
  }
  return map;
}

export function useTeamStats(eventCode) {
  const path = paths.eventTeams(eventCode);
  const saved = readSaved(path);
  const [state, setState] = useState(() => ({ map: saved ? toMap(saved.data) : {}, at: saved?.at || null }));
  const refresh = useCallback(async () => {
    if (!eventCode) return;
    const r = await getJson(path);
    if (r.ok) setState({ map: toMap(r.data), at: r.at });
  }, [eventCode, path]);
  useEffect(() => {
    setState(() => { const s = readSaved(path); return { map: s ? toMap(s.data) : {}, at: s?.at || null }; });
    refresh();
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), 60000);
    return () => clearInterval(id);
  }, [refresh, path]);
  return { ...state, refresh };
}

// TEAM NAMES at this event: one request for all of them, saved on the device.
const NAMES_Q = 'query($s:Int!,$c:String!){ eventByCode(season:$s, code:$c){ teams { teamNumber team { name } } } }';
const namesKey = (event) => `names/${SEASON}/${event}`;
const toNames = (data) => Object.fromEntries((data?.eventByCode?.teams || []).map((t) => [t.teamNumber, t.team?.name || '']));

export function useTeamNames(eventCode) {
  const [names, setNames] = useState(() => toNames(readSaved(namesKey(eventCode))?.data));
  useEffect(() => {
    if (!eventCode) return undefined;
    setNames(toNames(readSaved(namesKey(eventCode))?.data));
    let alive = true;
    getGraph(namesKey(eventCode), NAMES_Q, { s: SEASON, c: eventCode }).then((r) => { if (alive && r.ok) setNames(toNames(r.data)); });
    return () => { alive = false; };
  }, [eventCode]);
  return names;
}

// Sum of OPR = a rough guess of how many points an alliance scores (penalties not included)
export function allianceStrength(teams, map) {
  const vals = teams.map((n) => map[n]?.opr).filter((v) => typeof v === 'number');
  return vals.length === teams.length && vals.length ? Math.round(vals.reduce((a, b) => a + b, 0)) : null;
}

// Web pages with more detail
export const links = {
  scoutTeam: (n) => `https://ftcscout.org/teams/${n}?season=${SEASON}`,
  firstTeam: (n) => `https://ftc-events.firstinspires.org/${SEASON}/team/${n}`,
  firstRankings: (event) => `https://ftc-events.firstinspires.org/${SEASON}/${event}/rankings`,
  scoutRankings: (event) => `https://ftcscout.org/events/${SEASON}/${event}/rankings`
};

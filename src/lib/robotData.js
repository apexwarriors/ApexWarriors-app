// Loads public/data/robot-data.json (made by tools/analyze_logs.py) and does the math for the Data tab.
import { useEffect, useState } from 'react';

export function useRobotData() {
  const [state, setState] = useState({ data: null, error: '' });
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/robot-data.json`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((data) => setState({ data, error: '' }))
      .catch(() => setState({ data: null, error: 'Robot data is not loaded on this device yet. Open the app once with signal.' }));
  }, []);
  return state;
}

export const median = (xs) => {
  const a = xs.filter((x) => x != null && Number.isFinite(x)).sort((p, q) => p - q);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

export const fmtDay = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// Median dip and recovery per practice day
export function shooterByDay(shots) {
  const by = {};
  for (const [day, , , , dip, rec] of shots) (by[day] ||= []).push([dip, rec]);
  return Object.keys(by).sort().map((day) => ({
    day: fmtDay(day), n: by[day].length,
    dip: median(by[day].map((x) => x[0])), rec: median(by[day].map((x) => x[1]))
  })).filter((d) => d.n >= 5);
}

// Calibration hit rate per 4-inch distance band
export function hitRateByDistance(rows, ball = 'P') {
  const by = {};
  for (const [, b, dist, , , hit] of rows) {
    if (b !== ball || dist == null || dist <= 0) continue;   // dist <= 0 = camera saw no tag
    const band = Math.floor(dist / 4) * 4;
    (by[band] ||= []).push(hit);
  }
  return Object.keys(by).map(Number).sort((a, b) => a - b).map((band) => ({
    band: `${band}–${band + 4}`, n: by[band].length, rate: Math.round((100 * by[band].reduce((s, x) => s + x, 0)) / by[band].length)
  })).filter((d) => d.n >= 3);
}

export const routineOf = (kind) => (kind.endsWith('_simple') ? 'simple' : kind.includes('close') ? 'close' : kind.includes('away') ? 'away' : 'other');
export const allianceOf = (kind) => (kind.startsWith('blue') ? 'Blue' : 'Red');

// The two-tip funnel for full-length runs
export function autoFunnel(runs) {
  const full = runs.filter((r) => r.end >= 29);
  const fired = full.filter((r) => (r.bursts[0] || 0) > 0);
  const tip1 = full.filter((r) => r.hive === 'DOWN');
  const far = tip1.filter((r) => (r.bursts[1] || 0) > 0);
  const far2 = tip1.filter((r) => (r.bursts[1] || 0) >= 2);
  const parked = full.filter((r) => r.park != null && (r.timeUp == null || r.park < r.timeUp));
  return { full: full.length, steps: [
    { label: 'Preloads shot', n: fired.length },
    { label: 'Hive down on return (tip 1)', n: tip1.length },
    { label: 'Far shot fired 1+ balls', n: far.length },
    { label: 'Far shot fired 2+ balls', n: far2.length },
    { label: 'Parked before 30 s', n: parked.length }
  ] };
}

export function autoTiming(runs) {
  const full = runs.filter((r) => r.end >= 29);
  return {
    firstBall: median(full.map((r) => r.firstBall)),
    back: median(full.map((r) => r.back)),
    farGate: median(full.map((r) => r.farGate)),
    park: median(full.map((r) => r.park))
  };
}

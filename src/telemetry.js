// Practice-log handling for the Apex Warriors app.
// Accepts either the summary JSON written by tools/build_log_summary.py, or raw
// biobuzz_log_MMDD_HHMMSS[_TAG].csv files straight from the Control Hub.
// Only numbers the robot logged are used; missing values stay null.
import { get, set } from 'idb-keyval';

const KEY = 'apex30451_v2_telemetry';
const YEAR = 2026;
const NAME_RE = /biobuzz_log_(\d{4})_(\d{6})(?:_(.+))?\.csv$/i;
const START_RE = /^SHOT_START_(\d+)$/;
const END_RE = /^SHOT_END_(\d+)\(([^)]*)\)$/;

export async function loadTelemetry() {
  try {
    return (await get(KEY)) || [];
  } catch {
    return [];
  }
}

export async function saveTelemetry(sessions) {
  try {
    await set(KEY, sessions);
  } catch {
    // storage full or unavailable; data stays in memory for this visit
  }
}

const num = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
};

export const median = (xs) => {
  const a = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)).sort((p, q) => p - q);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return Math.round((a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2) * 1000) / 1000;
};

const round = (x, n = 2) => (x === null ? null : Math.round(x * 10 ** n) / 10 ** n);

export function parseRawLog(fileName, text) {
  const m = NAME_RE.exec(fileName);
  if (!m) return null;
  const lines = text.replace(/\0/g, '').split(/\r?\n/);
  const header = (lines[0] || '').split(',').map((h) => h.trim());
  const col = Object.fromEntries(header.map((h, i) => [h, i]));
  if (col.event === undefined) return null;
  const g = (row, k) => (col[k] !== undefined ? row[col[k]] : undefined);

  const [mmdd, hms, tag] = [m[1], m[2], m[3] || null];
  const started = new Date(YEAR, +mmdd.slice(0, 2) - 1, +mmdd.slice(2), +hms.slice(0, 2), +hms.slice(2, 4), +hms.slice(4));
  const pad = (n) => String(n).padStart(2, '0');
  const startedIso = `${YEAR}-${mmdd.slice(0, 2)}-${mmdd.slice(2)}T${pad(started.getHours())}:${pad(started.getMinutes())}:${pad(started.getSeconds())}`;

  let alliance = null, pipeline = null, pid = null, lastT = 0, rows = 0;
  const volts = [], amps = [], shots = {};
  for (let li = 1; li < lines.length; li++) {
    const row = lines[li].split(',');
    if (row.length < 5) continue;
    rows++;
    const t = num(g(row, 'time_s'));
    if (t !== null) lastT = t;
    const v = num(g(row, 'battery_v'));
    if (v && v > 6) volts.push(v);
    const a = num(g(row, 'current_a'));
    if (a !== null) amps.push(a);
    if (!pid && num(g(row, 'vel_p')) !== null) pid = { p: num(g(row, 'vel_p')), i: num(g(row, 'vel_i')), d: num(g(row, 'vel_d')) };
    const ev = g(row, 'event') || '';
    if (!ev) continue;
    for (const tok of ev.split(';')) {
      if (tok.startsWith('ALLIANCE_')) alliance = tok.slice(9);
      else if (tok.startsWith('PIPELINE_')) pipeline = tok.slice(9);
      const sm = START_RE.exec(tok);
      if (sm) {
        const n = +sm[1];
        const dist = num(g(row, 'distance_in'));
        const tg = num(g(row, 'tag'));
        shots[n] = {
          n,
          t: round(t, 2),
          ball: g(row, 'ball') || null,
          target: num(g(row, 'target_rpm')),
          tilt: num(g(row, 'tilt')),
          tag: tg !== null && tg >= 0 ? tg : null,
          dist: dist !== null && dist >= 0 ? round(dist, 1) : null,
          batt: round(v, 2),
          ready_at_start: g(row, 'ready') === '1'
        };
      }
      const em = END_RE.exec(tok);
      if (em) {
        const n = +em[1];
        shots[n] = Object.assign(shots[n] || { n }, {
          end: em[2],
          before: num(g(row, 'rpm_before')),
          lowest: num(g(row, 'lowest_rpm')),
          dip: num(g(row, 'dip_rpm')),
          dip_pct: num(g(row, 'dip_pct')),
          recover_s: num(g(row, 'back_in_band_s')),
          ready_s: num(g(row, 'ready_s')),
          gap_s: num(g(row, 'since_prev_ball_s'))
        });
      }
    }
  }
  if (!rows) return null;
  const list = Object.values(shots).sort((p, q) => p.n - q.n);
  const ended = list.filter((s) => s.end);
  const byBall = {};
  list.forEach((s) => { const b = s.ball || '?'; byBall[b] = (byBall[b] || 0) + 1; });
  const reasons = {};
  ended.forEach((s) => { reasons[s.end] = (reasons[s.end] || 0) + 1; });
  return {
    id: fileName.replace(/\.csv$/i, ''),
    file: fileName,
    folder: 'imported',
    started: startedIso,
    mode: tag,
    alliance,
    pipeline,
    duration_s: round(lastT, 1),
    rows,
    corrupted: text.includes('\0'),
    battery_min: volts.length ? round(Math.min(...volts)) : null,
    battery_max: volts.length ? round(Math.max(...volts)) : null,
    peak_current_a: amps.length ? round(Math.max(...amps)) : null,
    pid,
    shots_total: list.length,
    shots_by_ball: byBall,
    median_dip_rpm: median(ended.map((s) => s.dip)),
    median_dip_pct: median(ended.map((s) => s.dip_pct)),
    median_recover_s: median(ended.map((s) => s.recover_s)),
    median_gap_s: median(ended.map((s) => s.gap_s)),
    end_reasons: reasons,
    shots: list
  };
}

// Read a set of picked files: summary JSON and/or raw CSV logs.
// Returns { sessions, notes } where notes lists what was skipped and why.
export async function readLogFiles(files) {
  const sessions = [];
  const notes = [];
  for (const f of files) {
    const text = await f.text();
    if (f.name.toLowerCase().endsWith('.json')) {
      try {
        const d = JSON.parse(text);
        if (d.format === 'apex30451-log-summary' && Array.isArray(d.sessions)) sessions.push(...d.sessions);
        else if (d.format === 'apex30451-team-data' && Array.isArray(d.data?.telemetry)) sessions.push(...d.data.telemetry);
        else notes.push(`${f.name}: not a log summary file`);
      } catch {
        notes.push(`${f.name}: could not read JSON`);
      }
    } else if (NAME_RE.test(f.name)) {
      const s = parseRawLog(f.name, text);
      if (s) sessions.push(s);
      else notes.push(`${f.name}: empty or no event column`);
    } else {
      notes.push(`${f.name}: skipped (only biobuzz_log_*.csv or summary .json)`);
    }
  }
  return { sessions, notes };
}

// Merge by log id; a session with more rows (more complete copy) wins.
export function mergeSessions(existing, incoming) {
  const map = new Map(existing.map((s) => [s.id, s]));
  let added = 0, updated = 0;
  for (const s of incoming) {
    const old = map.get(s.id);
    if (!old) { map.set(s.id, s); added++; }
    else if ((s.rows || 0) > (old.rows || 0)) { map.set(s.id, s); updated++; }
  }
  const merged = [...map.values()].sort((a, b) => (a.started < b.started ? -1 : 1));
  return { merged, added, updated };
}

// Per-day trend for the chart.
export function dailyTrend(sessions) {
  const days = new Map();
  for (const s of sessions) {
    const day = s.started.slice(0, 10);
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(...s.shots.filter((x) => x.end));
  }
  return [...days.entries()]
    .filter(([, shots]) => shots.length)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, shots]) => ({
      day,
      shots: shots.length,
      dip: median(shots.map((x) => x.dip)),
      recover: median(shots.map((x) => x.recover_s)),
      gap: median(shots.map((x) => x.gap_s))
    }));
}

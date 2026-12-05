import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Radio, Bot, ExternalLink } from 'lucide-react';

// Live match schedule from FTCScout (public, no key). Refreshes when the app opens,
// when it comes back to the foreground, and every 60 s while open and online.
// The last good copy is kept so the schedule still shows with no signal.

const SEASON = 2026;
const OUR_TEAM = 30451;
const KEY = 'apex30451_v2_live_';

const load = (k, d) => { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* ignore */ } };

// Accepts the FTCScout match shape and a few likely variants.
function normalize(raw) {
  const list = Array.isArray(raw) ? raw : raw?.matches || [];
  return list.map((m) => {
    const level = m.tournamentLevel || m.level || 'Quals';
    const teams = (m.teams || []).map((t) => ({
      n: t.teamNumber ?? t.team ?? t.number,
      a: String(t.alliance || t.station || '').toLowerCase().startsWith('b') ? 'Blue' : 'Red',
      st: t.station || ''
    }));
    const sc = m.scores || {};
    const red = sc.red?.totalPoints ?? sc.red?.total ?? m.scoreRedFinal ?? null;
    const blue = sc.blue?.totalPoints ?? sc.blue?.total ?? m.scoreBlueFinal ?? null;
    const short = /qual/i.test(level) ? 'Q' : /semi/i.test(level) ? 'SF' : /final/i.test(level) ? 'F' : /double|elim|playoff/i.test(level) ? 'P' : level.slice(0, 2);
    return {
      key: `${short}${m.series ? m.series + '-' : ''}${m.matchNum ?? m.id}`,
      label: `${short}${m.series && short !== 'Q' ? m.series + '-' : ''}${m.matchNum ?? ''}`,
      order: (/qual/i.test(level) ? 0 : 1000) + (m.series || 0) * 50 + (m.matchNum || m.id || 0),
      time: m.actualStartTime || m.scheduledStartTime || null,
      played: m.hasBeenPlayed ?? (red !== null && blue !== null),
      red: teams.filter((t) => t.a === 'Red').map((t) => t.n),
      blue: teams.filter((t) => t.a === 'Blue').map((t) => t.n),
      redScore: red,
      blueScore: blue
    };
  }).sort((a, b) => a.order - b.order);
}

// Backup: our matches as posted on FIRST's official page this morning (Dec 5).
// Used only while FTCScout has nothing for this event. Times can slip during the day.
const POSTED = {
  USMIOCLT: [
    ['Q4', '2026-12-05T11:21:00-05:00', [15471, 30451], [23590, 11717]],
    ['Q9', '2026-12-05T11:56:00-05:00', [8531, 7693], [18954, 30451]],
    ['Q15', '2026-12-05T13:14:00-05:00', [30451, 23479], [23833, 23596]],
    ['Q27', '2026-12-05T14:38:00-05:00', [14066, 23439], [30451, 14757]],
    ['Q33', '2026-12-05T15:20:00-05:00', [10016, 22918], [30612, 30451]]
  ].map(([label, time, red, blue], i) => ({
    key: label, label, order: i, time, played: false, red, blue, redScore: null, blueScore: null
  }))
};

const fmtTime = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'TBD');

export default function LiveSchedule({ ui, onPlanAuton, compact = false }) {
  const [eventCode, setEventCode] = useState(() => load('event', 'USMIOCLT'));
  const [matches, setMatches] = useState(() => load('matches', []));
  const [updated, setUpdated] = useState(() => load('updated', null));
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [onlyOurs, setOnlyOurs] = useState(true);
  const [changed, setChanged] = useState('');

  const refresh = useCallback(async () => {
    if (!eventCode) return;
    if (!navigator.onLine) { setStatus('No signal — showing the last saved schedule'); return; }
    setBusy(true);
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 10000);   // don't hang on slow event Wi-Fi / cell
      let res;
      try {
        res = await fetch(`https://api.ftcscout.org/rest/v1/events/${SEASON}/${eventCode}/matches`, { cache: 'no-store', signal: ctl.signal });
      } catch (err) {
        throw new Error(err.name === 'AbortError' ? 'FTCScout is slow right now (10 s timeout)' : 'Could not reach FTCScout');
      } finally {
        clearTimeout(timer);
      }
      if (res.status === 404) throw new Error('Event not found on FTCScout yet');
      if (!res.ok) throw new Error(`FTCScout error ${res.status}`);
      const list = normalize(await res.json());
      const old = load('matches', []);
      const sig = (arr) => JSON.stringify(arr.map((m) => [m.key, m.time, m.red, m.blue, m.redScore, m.blueScore]));
      if (old.length && sig(old) !== sig(list)) setChanged('Schedule changed — updated just now');
      setMatches(list); save('matches', list);
      const now = new Date().toISOString();
      setUpdated(now); save('updated', now);
      setStatus(list.length ? '' : 'FTCScout has no matches for this event yet (it can lag FIRST by a while). Use the FIRST official page link meanwhile.');
    } catch (e) {
      setStatus(`${e.message || 'Could not reach FTCScout'} — showing the last saved schedule`);
    } finally {
      setBusy(false);
    }
  }, [eventCode]);

  useEffect(() => {
    refresh();
    const onVis = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', refresh);
    const id = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 60000);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', refresh); clearInterval(id); };
  }, [refresh]);

  useEffect(() => { if (changed) { const id = setTimeout(() => setChanged(''), 10000); return () => clearTimeout(id); } }, [changed]);

  const usingPosted = !matches.length && !!POSTED[eventCode];
  const base = usingPosted ? POSTED[eventCode] : matches;
  const ours = useMemo(() => base.filter((m) => m.red.includes(OUR_TEAM) || m.blue.includes(OUR_TEAM)), [base]);
  const nextOurs = usingPosted
    ? ours.find((m) => new Date(m.time).getTime() > Date.now() - 8 * 60000) // posted backup: next by clock
    : ours.find((m) => !m.played);
  const shown = compact ? (nextOurs ? [nextOurs] : []) : onlyOurs || usingPosted ? ours : matches;

  const team = (n) => (
    <span key={n} className={n === OUR_TEAM ? 'font-black underline' : ''}>{n}</span>
  );

  const card = (m) => {
    const ourAlliance = m.red.includes(OUR_TEAM) ? 'Red' : m.blue.includes(OUR_TEAM) ? 'Blue' : null;
    const isNext = nextOurs && m.key === nextOurs.key;
    return (
      <div key={m.key} className={`p-3 rounded-xl border ${isNext ? 'border-amber-500 ring-2 ring-amber-500/40' : ''} ${ui.sub}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-extrabold">{m.label}</span>
            <span className={`text-xs ${ui.muted}`}>{fmtTime(m.time)}</span>
            {isNext && <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">OUR NEXT</span>}
          </div>
          {m.played && m.redScore !== null && (
            <span className="text-xs font-extrabold">
              <span style={{ color: '#B92219' }}>{m.redScore}</span> – <span style={{ color: '#2563EB' }}>{m.blueScore}</span>
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 mt-1.5 text-xs">
          <div className="px-2 py-1 rounded-lg bg-[#B92219]/10 space-x-2"><span className="font-bold text-[#B92219]">Red</span>{m.red.map(team)}</div>
          <div className="px-2 py-1 rounded-lg bg-blue-500/10 space-x-2"><span className="font-bold text-blue-500">Blue</span>{m.blue.map(team)}</div>
        </div>
        {ourAlliance && !m.played && onPlanAuton && (
          <button onClick={() => onPlanAuton(ourAlliance)}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-bold"
            style={{ background: ourAlliance === 'Red' ? '#B92219' : '#2563EB' }}>
            <Bot className="w-3.5 h-3.5" /> Show auton plays ({ourAlliance})
          </button>
        )}
      </div>
    );
  };

  return (
    <div className={`border rounded-2xl p-4 shadow-sm space-y-3 ${ui.card}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-extrabold flex items-center gap-2">
          <Radio className="w-4 h-4 text-emerald-500" /> {compact ? 'Our next match (live)' : 'Live event schedule'}
        </h3>
        <div className="flex items-center gap-2">
          <span className={`text-[11px] ${ui.muted}`}>{updated ? `Updated ${fmtTime(updated)}` : 'Not loaded yet'}</span>
          <button onClick={refresh} disabled={busy} className={`p-1.5 rounded-lg border ${ui.sub}`} aria-label="Refresh schedule">
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      {changed && <div className="p-2 rounded-lg bg-amber-500/15 text-amber-600 text-xs font-bold">{changed}</div>}
      {usingPosted && (
        <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 text-xs font-bold">
          Showing our 5 matches from FIRST's posted schedule (backup). Times can slip — check the queue or the FIRST page for the latest.
        </div>
      )}
      {status && !usingPosted && <div className={`text-xs ${ui.muted}`}>{status}</div>}
      {!compact && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 font-bold">
            Event code
            <input value={eventCode} onChange={(e) => setEventCode(e.target.value.toUpperCase())}
              onBlur={() => { save('event', eventCode); refresh(); }}
              className={`w-28 px-2 py-1 rounded-lg border font-mono ${ui.input}`} />
          </label>
          <label className="flex items-center gap-1.5 font-bold">
            <input type="checkbox" checked={onlyOurs} onChange={(e) => setOnlyOurs(e.target.checked)} /> Only our matches
          </label>
          <a href={`https://ftc-events.firstinspires.org/${SEASON}/${eventCode}/qualifications`} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1 text-blue-500 font-bold"><ExternalLink className="w-3.5 h-3.5" /> FIRST official page</a>
        </div>
      )}
      <div className="space-y-2">
        {shown.length ? shown.map(card) : (
          <p className={`text-xs ${ui.muted}`}>{matches.length ? 'No upcoming match for 30451.' : 'No matches loaded yet.'}</p>
        )}
      </div>
      <p className={`text-[10px] ${ui.muted}`}>Data: FTCScout (from FIRST). Refreshes on open, when you come back to the app, and every minute.</p>
    </div>
  );
}

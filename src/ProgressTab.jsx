import React, { useMemo, useRef, useState } from 'react';
import { TrendingUp, Upload, ChevronDown, ChevronUp, CheckCircle2, Trash2, AlertTriangle } from 'lucide-react';
import { readLogFiles, mergeSessions, dailyTrend, median } from './telemetry.js';

const fmt = (v, unit = '', digits) => {
  if (v === null || v === undefined) return '—';
  const s = digits !== undefined ? Number(v).toFixed(digits) : String(v);
  return unit ? `${s} ${unit}` : s;
};
const fmtDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fmtTime = (iso) => iso.slice(11, 16);

// One small single-series trend chart (two separate charts instead of a dual axis).
function TrendChart({ title, subtitle, points, valueKey, unit, digits, color, ui, isDark }) {
  const [hover, setHover] = useState(null);
  const W = 560, H = 170, L = 44, R = 26, T = 14, B = 28;
  const vals = points.map((p) => p[valueKey]).filter((v) => v !== null);
  if (!vals.length) return null;
  const raw = Math.max(...vals) * 1.05 || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * mag).find((st) => st * 2 >= raw);
  const max = step * 2;
  const x = (i) => L + (points.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const path = points
    .map((p, i) => (p[valueKey] === null ? null : `${x(i)},${y(p[valueKey])}`))
    .filter(Boolean)
    .join(' L ');
  const ticks = [0, step, max].map((v) => Math.round(v * 100) / 100);
  const grid = isDark ? '#334155' : '#e2e8f0';
  const axis = isDark ? '#94a3b8' : '#64748b';
  const labelEvery = Math.max(1, Math.ceil(points.length / 8));
  const hp = hover !== null ? points[hover] : null;
  return (
    <div className={`border rounded-2xl p-4 shadow-sm ${ui.card}`}>
      <h3 className="font-extrabold text-sm sm:text-base">{title}</h3>
      <p className={`text-xs mb-2 ${ui.muted}`}>{subtitle}</p>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={grid} strokeWidth="1" />
              <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={axis}>{t}</text>
            </g>
          ))}
          {points.map((p, i) =>
            i % labelEvery === 0 || i === points.length - 1 ? (
              <text key={p.day} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={axis}>{fmtDay(p.day)}</text>
            ) : null
          )}
          {hp && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke={axis} strokeDasharray="3 3" />}
          <path d={`M ${path}`} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          {points.map((p, i) =>
            p[valueKey] === null ? null : (
              <circle key={p.day} cx={x(i)} cy={y(p[valueKey])} r={hover === i ? 5 : 4} fill={color}
                stroke={isDark ? '#0f172a' : '#ffffff'} strokeWidth="2" />
            )
          )}
          {points.map((p, i) => (
            <rect key={`hit-${p.day}`} x={x(i) - 14} y={T} width="28" height={H - T - B} fill="transparent"
              onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
          ))}
        </svg>
        {hp && (
          <div className={`absolute top-1 right-1 text-xs px-2.5 py-1.5 rounded-lg border shadow ${ui.card}`}>
            <div className="font-bold">{fmtDay(hp.day)}</div>
            <div>{fmt(hp[valueKey], unit, digits)} median</div>
            <div className={ui.muted}>{hp.shots} shots</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProgressTab({ sessions, onChange, ui, isDark }) {
  const fileRef = useRef(null);
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [onlyShots, setOnlyShots] = useState(true);
  const [openId, setOpenId] = useState(null);
  const [showCount, setShowCount] = useState(40);

  const withShots = useMemo(() => sessions.filter((s) => s.shots_total > 0), [sessions]);
  const allEnded = useMemo(() => sessions.flatMap((s) => s.shots.filter((x) => x.end)), [sessions]);
  const trend = useMemo(() => dailyTrend(sessions), [sessions]);
  const totals = useMemo(() => ({
    sessions: sessions.length,
    shots: sessions.reduce((a, s) => a + s.shots_total, 0),
    hours: sessions.reduce((a, s) => a + (s.duration_s || 0), 0) / 3600,
    dip: median(allEnded.map((x) => x.dip)),
    recover: median(allEnded.map((x) => x.recover_s)),
    gap: median(allEnded.map((x) => x.gap_s))
  }), [sessions, allEnded]);

  const list = useMemo(() => [...(onlyShots ? withShots : sessions)].reverse(), [onlyShots, withShots, sessions]);
  const first = sessions[0]?.started, last = sessions[sessions.length - 1]?.started;

  const onFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    const { sessions: incoming, notes } = await readLogFiles(files);
    const { merged, added, updated } = mergeSessions(sessions, incoming);
    await onChange(merged);
    setBusy(false);
    setToast(`Added ${added} log(s), updated ${updated}.` + (notes.length ? ` Skipped: ${notes.join('; ')}` : ''));
    setTimeout(() => setToast(''), 8000);
  };

  return (
    <div className="space-y-5">
      <div className={`border rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${ui.card}`}>
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-500 mb-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> Robot practice logs
          </span>
          <h2 className="text-xl font-extrabold">Season Progress &amp; Practice Telemetry</h2>
          <p className={`text-xs sm:text-sm ${ui.sec}`}>
            Numbers come straight from the robot's biobuzz_log files. Blank (—) means the robot didn't log it.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" multiple accept=".json,.csv" onChange={onFiles} className="hidden" />
          <button onClick={() => fileRef.current?.click()} disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B92219] text-white text-xs sm:text-sm font-bold disabled:opacity-60">
            <Upload className="w-4 h-4" /> {busy ? 'Reading…' : 'Import logs'}
          </button>
          {sessions.length > 0 && (
            <button
              onClick={async () => {
                if (window.confirm('Remove all practice logs from this device? (Your log files are not touched.)')) await onChange([]);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold ${ui.sub}`}>
              <Trash2 className="w-4 h-4" /> Clear
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-bold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {toast}
        </div>
      )}

      {sessions.length === 0 ? (
        <div className={`border rounded-2xl p-6 text-sm space-y-2 ${ui.card}`}>
          <p className="font-bold">No practice logs on this device yet.</p>
          <p className={ui.sec}>
            Tap <strong>Import logs</strong> and pick <code>log_summary.json</code> (made by the summary script on the team laptop),
            or pick one or more <code>biobuzz_log_*.csv</code> files straight from the Control Hub.
            A team data file from <strong>Team Share → Export</strong> also works.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {[
              ['Logged sessions', totals.sessions, `${fmtDay(first.slice(0, 10))} – ${fmtDay(last.slice(0, 10))}`],
              ['Shots', totals.shots.toLocaleString(), `${withShots.length} sessions with shots`],
              ['Robot time', `${totals.hours.toFixed(1)} h`, 'flywheel on, logging'],
              ['Median dip', fmt(totals.dip, 'RPM'), 'speed lost per shot'],
              ['Median recovery', fmt(totals.recover, 's'), 'back in speed band'],
              ['Median ball gap', fmt(totals.gap, 's'), 'time between balls']
            ].map(([label, value, sub]) => (
              <div key={label} className={`p-3 rounded-xl border ${ui.card}`}>
                <div className={`text-xs font-semibold ${ui.muted}`}>{label}</div>
                <div className="text-lg font-extrabold mt-0.5">{value}</div>
                <div className={`text-[11px] ${ui.sec}`}>{sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TrendChart title="Recovery time by practice day" subtitle="Median seconds to get back in the speed band after a shot (lower is better)"
              points={trend} valueKey="recover" unit="s" digits={2} color="#B92219" ui={ui} isDark={isDark} />
            <TrendChart title="Flywheel dip by practice day" subtitle="Median RPM lost when a ball goes through (lower is better)"
              points={trend} valueKey="dip" unit="RPM" digits={0} color="#2563EB" ui={ui} isDark={isDark} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <h3 className="font-extrabold">Sessions (newest first)</h3>
            <label className={`flex items-center gap-2 text-xs font-bold ${ui.sec}`}>
              <input type="checkbox" checked={onlyShots} onChange={(e) => setOnlyShots(e.target.checked)} />
              Only sessions with shots
            </label>
          </div>

          <div className="space-y-2.5">
            {list.slice(0, showCount).map((s) => {
              const open = openId === s.id;
              const balls = Object.entries(s.shots_by_ball || {}).map(([b, n]) => `${n} ${b.toLowerCase()}`).join(', ');
              return (
                <div key={s.id} className={`border rounded-2xl shadow-sm overflow-hidden ${ui.card}`}>
                  <button onClick={() => setOpenId(open ? null : s.id)}
                    className="w-full text-left p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#B92219] text-white">
                          {fmtDay(s.started.slice(0, 10))} {fmtTime(s.started)}
                        </span>
                        {s.mode && <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/15 text-blue-500">{s.mode}</span>}
                        {s.alliance && <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${ui.sub}`}>{s.alliance}</span>}
                        {s.corrupted && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-500">
                            <AlertTriangle className="w-3 h-3" /> partly damaged file
                          </span>
                        )}
                      </div>
                      <div className={`text-xs font-mono ${ui.muted}`}>{s.file}</div>
                      <p className={`text-xs ${ui.sec}`}>
                        {s.shots_total} shots{balls ? ` (${balls})` : ''} • {fmt(s.duration_s ? s.duration_s / 60 : null, 'min', 1)} • Battery {fmt(s.battery_min)}–{fmt(s.battery_max, 'V')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="grid grid-cols-3 gap-3 text-right">
                        <div><div className={`text-[11px] ${ui.muted}`}>Dip</div><div className="text-sm font-extrabold">{fmt(s.median_dip_rpm, 'RPM')}</div></div>
                        <div><div className={`text-[11px] ${ui.muted}`}>Recovery</div><div className="text-sm font-extrabold">{fmt(s.median_recover_s, 's')}</div></div>
                        <div><div className={`text-[11px] ${ui.muted}`}>Ball gap</div><div className="text-sm font-extrabold">{fmt(s.median_gap_s, 's')}</div></div>
                      </div>
                      {open ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </button>
                  {open && (
                    <div className={`px-4 pb-4 pt-3 border-t border-slate-500/20 space-y-3 ${ui.sub}`}>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className={`p-2.5 rounded-xl border ${ui.card}`}><span className={`block ${ui.muted}`}>Velocity PID</span>
                          <strong>{s.pid ? `P=${s.pid.p}, I=${s.pid.i}, D=${s.pid.d}` : 'not in this log'}</strong></div>
                        <div className={`p-2.5 rounded-xl border ${ui.card}`}><span className={`block ${ui.muted}`}>Peak current</span><strong>{fmt(s.peak_current_a, 'A')}</strong></div>
                        <div className={`p-2.5 rounded-xl border ${ui.card}`}><span className={`block ${ui.muted}`}>Limelight pipeline</span><strong>{fmt(s.pipeline)}</strong></div>
                        <div className={`p-2.5 rounded-xl border ${ui.card}`}><span className={`block ${ui.muted}`}>How shots ended</span>
                          <strong>{Object.entries(s.end_reasons || {}).map(([k, n]) => `${n} ${k.replace('_', ' ')}`).join(', ') || '—'}</strong></div>
                      </div>
                      {s.shots.length > 0 && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className={ui.muted}>
                                {['#', 'Ball', 'Target', 'Tilt', 'Tag', 'Dist (in)', 'Battery', 'Dip', 'Recovery', 'Gap', 'Ended'].map((h) => (
                                  <th key={h} className="text-left font-semibold py-1 pr-3">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {s.shots.map((x) => (
                                <tr key={x.n} className="border-t border-slate-500/15">
                                  <td className="py-1 pr-3">{x.n}</td>
                                  <td className="pr-3">{fmt(x.ball)}</td>
                                  <td className="pr-3">{fmt(x.target)}</td>
                                  <td className="pr-3">{fmt(x.tilt)}</td>
                                  <td className="pr-3">{fmt(x.tag)}</td>
                                  <td className="pr-3">{fmt(x.dist)}</td>
                                  <td className="pr-3">{fmt(x.batt, 'V')}</td>
                                  <td className="pr-3">{fmt(x.dip, 'RPM')}</td>
                                  <td className="pr-3">{fmt(x.recover_s, 's')}</td>
                                  <td className="pr-3">{fmt(x.gap_s, 's')}</td>
                                  <td className="pr-3">{fmt(x.end ? x.end.replace('_', ' ') : null)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {list.length > showCount && (
              <button onClick={() => setShowCount(showCount + 40)} className={`w-full py-2.5 rounded-xl border text-sm font-bold ${ui.sub}`}>
                Show more ({list.length - showCount} left)
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

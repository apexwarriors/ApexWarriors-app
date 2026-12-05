import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Settings2, Bot } from 'lucide-react';
import { ROUTINES, P, toField, buildTimeline, poseAt } from './autonData.js';

const RED = '#B92219';
const BLUE = '#2563EB';
const ROBOT_W = 17.5, ROBOT_L = 17.8;

function loadStarts() {
  try { return JSON.parse(localStorage.getItem('apex30451_v2_auton_starts') || '{}'); } catch { return {}; }
}

export default function AutonTab({ ui, isDark, initialAlliance }) {
  const [alliance, setAlliance] = useState(initialAlliance || 'Red');
  const [routineId, setRoutineId] = useState('close');
  const routine = ROUTINES.find((r) => r.id === routineId);
  const [scenario, setScenario] = useState(routine.scenarios[0].id);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [t, setT] = useState(0);
  const [showSetup, setShowSetup] = useState(false);
  const [placing, setPlacing] = useState(false);
  const svgRef = useRef(null);
  const [starts, setStarts] = useState(loadStarts);

  useEffect(() => { if (initialAlliance) setAlliance(initialAlliance); }, [initialAlliance]);

  const start = starts[routineId] || routine.defaultStart;
  const timeline = useMemo(() => buildTimeline(routine, scenario), [routine, scenario]);
  const { index, pose } = poseAt(timeline, t);
  const fp = toField(pose, start, alliance);
  const color = alliance === 'Red' ? RED : BLUE;

  // animation loop
  const last = useRef(null);
  useEffect(() => {
    if (!playing) { last.current = null; return; }
    let raf;
    const tick = (now) => {
      if (last.current !== null) {
        const dt = ((now - last.current) / 1000) * speed;
        setT((x) => {
          const nx = x + dt;
          if (nx >= timeline.total) { setPlaying(false); return timeline.total; }
          return nx;
        });
      }
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, timeline.total]);

  const pick = (rid) => {
    const r = ROUTINES.find((x) => x.id === rid);
    setRoutineId(rid); setScenario(r.scenarios[0].id); setT(0); setPlaying(true);
  };

  // full path polyline in field coords (+ how much is already driven)
  const pts = useMemo(() => {
    const out = [toField(P.start, start, alliance)];
    timeline.segs.forEach((s) => { if (s.kind === 'move') out.push(toField(s.toPose, start, alliance)); });
    return out;
  }, [timeline, start, alliance]);
  const donePts = useMemo(() => {
    const out = [toField(P.start, start, alliance)];
    timeline.segs.forEach((s, i) => { if (s.kind === 'move' && i < index) out.push(toField(s.toPose, start, alliance)); });
    out.push(fp);
    return out;
  }, [timeline, index, fp.x, fp.y, start, alliance]);
  const labels = useMemo(() => {
    const seen = new Set(), out = [{ ...toField(P.sp1, start, alliance), label: 'SP1' }];
    timeline.segs.forEach((s) => {
      if (s.label && !seen.has(s.label)) { seen.add(s.label); out.push({ ...toField(s.toPose, start, alliance), label: s.label }); }
    });
    return out;
  }, [timeline, start, alliance]);

  const Y = (y) => 144 - y; // SVG y grows down; audience at the bottom
  const poly = (arr) => arr.map((p) => `${p.x.toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const seg = timeline.segs[index];
  const done = t >= timeline.total;
  const grid = isDark ? '#334155' : '#cbd5e1';
  const tile = isDark ? '#1e293b' : '#f1f5f9';
  const ink = isDark ? '#cbd5e1' : '#475569';

  const saveStart = (st) => {
    const ns = { ...starts, [routineId]: st };
    setStarts(ns);
    try { localStorage.setItem('apex30451_v2_auton_starts', JSON.stringify(ns)); } catch { /* ignore */ }
  };
  const onFieldTap = (e) => {
    if (!placing || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svgRef.current.getScreenCTM().inverse());
    let x = Math.min(135, Math.max(9, p.x)), y = Math.min(135, Math.max(9, 144 - p.y));
    if (alliance === 'Blue') { x = 144 - x; y = 144 - y; } // stored as the Red-side start
    let st = { ...start, x, y };
    for (let k = 0; k < 3; k++) {   // nudge until every path point is inside the walls (robot centre 9 in from a wall)
      const fpts = [P.start, ...timeline.segs.filter((sg) => sg.kind === 'move').map((sg) => sg.toPose)].map((q) => toField(q, st, 'Red'));
      const xs = fpts.map((q) => q.x), ys = fpts.map((q) => q.y);
      const dx = Math.max(0, 9 - Math.min(...xs)) - Math.max(0, Math.max(...xs) - 135);
      const dy = Math.max(0, 9 - Math.min(...ys)) - Math.max(0, Math.max(...ys) - 135);
      st = { ...st, x: st.x + dx, y: st.y + dy };
    }
    saveStart({ ...st, x: Math.round(st.x), y: Math.round(st.y) });
    setPlacing(false); setT(0); setPlaying(true);
  };
  const setStart = (k, v) => {
    const ns = { ...starts, [routineId]: { ...start, [k]: Number(v) } };
    setStarts(ns);
    try { localStorage.setItem('apex30451_v2_auton_starts', JSON.stringify(ns)); } catch { /* ignore */ }
  };

  return (
    <div className="space-y-4">
      <div className={`border rounded-2xl p-4 shadow-sm space-y-3 ${ui.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold flex items-center gap-2"><Bot className="w-5 h-5 text-[#B92219]" /> Autonomous Plays</h2>
            <p className={`text-xs ${ui.sec}`}>Paths and decisions from our Pedro Pathing code in FTC_2026 (Close + Away: Dec 5, 8:39 AM; Simple: Dec 4).</p>
          </div>
          <div className={`inline-flex rounded-xl border overflow-hidden ${ui.sub}`}>
            {['Red', 'Blue'].map((a) => (
              <button key={a} onClick={() => { setAlliance(a); setT(0); setPlaying(false); }}
                className="px-4 py-2 text-sm font-extrabold"
                style={alliance === a ? { background: a === 'Red' ? RED : BLUE, color: 'white' } : {}}>
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {ROUTINES.map((r) => (
            <button key={r.id} onClick={() => pick(r.id)}
              className={`px-2 py-2.5 rounded-xl border text-xs sm:text-sm font-bold leading-tight ${routineId === r.id ? 'text-white' : ui.sub}`}
              style={routineId === r.id ? { background: color, borderColor: color } : {}}>
              {r.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {routine.scenarios.map((s) => (
            <button key={s.id} onClick={() => { setScenario(s.id); setT(0); setPlaying(true); }}
              className={`px-3 py-1.5 rounded-full border text-xs font-bold ${scenario === s.id ? 'bg-slate-800 text-white border-slate-800' : ui.sub}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className={`lg:col-span-3 border rounded-2xl p-3 shadow-sm ${ui.card}`}>
          <svg ref={svgRef} onClick={onFieldTap} viewBox="-6 -6 156 162"
            className={`w-full h-auto select-none ${placing ? 'cursor-crosshair' : ''}`} role="img"
            aria-label={`${alliance} ${routine.name} autonomous path`}>
            <rect x="0" y="0" width="144" height="144" fill={tile} stroke={ink} strokeWidth="1.2" />
            {[24, 48, 72, 96, 120].map((v) => (
              <g key={v}>
                <line x1={v} y1="0" x2={v} y2="144" stroke={grid} strokeWidth="0.4" />
                <line x1="0" y1={v} x2="144" y2={v} stroke={grid} strokeWidth="0.4" />
              </g>
            ))}
            <rect x="-4" y="0" width="3" height="144" fill={RED} opacity="0.85" />
            <rect x="145" y="0" width="3" height="144" fill={BLUE} opacity="0.85" />
            <text x="72" y="153" textAnchor="middle" fontSize="5" fill={ink}>AUDIENCE</text>
            {placing && (
              <g pointerEvents="none">
                <rect x="0" y="0" width="144" height="144" fill={color} opacity="0.12" />
                <text x="72" y="10" textAnchor="middle" fontSize="6" fontWeight="800" fill={color}>Tap where the robot starts</text>
              </g>
            )}
            <polyline points={poly(pts)} fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 2" opacity="0.45" />
            <polyline points={poly(donePts)} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
            {labels.map((l) => (
              <g key={l.label}>
                <circle cx={l.x} cy={Y(l.y)} r="1.6" fill={color} />
                <text x={l.x > 118 ? l.x - 2.5 : l.x + 2.5} textAnchor={l.x > 118 ? 'end' : 'start'} y={Y(l.y) < 8 ? Y(l.y) + 6 : Y(l.y) - 2.5} fontSize="4.2" fontWeight="700" fill={ink}>{l.label}</text>
              </g>
            ))}
            {(() => { const s0 = toField(P.start, start, alliance); return (
              <text x={s0.x} y={Y(s0.y) + 13} textAnchor="middle" fontSize="4" fill={ink}>Start</text>); })()}
            <g transform={`translate(${fp.x} ${Y(fp.y)}) rotate(${-fp.h})`}>
              <rect x={-ROBOT_L / 2} y={-ROBOT_W / 2} width={ROBOT_L} height={ROBOT_W} rx="2"
                fill={color} fillOpacity="0.85" stroke={isDark ? '#0f172a' : 'white'} strokeWidth="1" />
              <polygon points={`${ROBOT_L / 2 - 1},0 ${ROBOT_L / 2 - 6},-4 ${ROBOT_L / 2 - 6},4`} fill="white" />
            </g>
            <text x={fp.x} y={Y(fp.y) + 1.6} textAnchor="middle" fontSize="4.2" fontWeight="800" fill="white" pointerEvents="none">30451</text>
          </svg>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <button onClick={() => { if (done) setT(0); setPlaying(!playing); }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-bold" style={{ background: color }}>
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {playing ? 'Pause' : done ? 'Replay' : 'Play'}
            </button>
            <button onClick={() => { setT(0); setPlaying(false); }} className={`p-2 rounded-xl border ${ui.sub}`} aria-label="Restart">
              <RotateCcw className="w-4 h-4" />
            </button>
            <button onClick={() => { setPlaying(false); setT(0); setPlacing(!placing); }}
              className={`px-3 py-2 rounded-xl border text-xs font-bold ${placing ? 'text-white' : ui.sub}`}
              style={placing ? { background: color, borderColor: color } : {}}>
              {placing ? 'Tap field…' : 'Set start'}
            </button>
            <input type="range" min="0" max={timeline.total} step="0.05" value={t}
              onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} className="flex-1 min-w-[140px]" aria-label="Scrub" />
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={`px-2 py-1.5 rounded-lg border text-xs ${ui.input}`}>
              <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
            </select>
          </div>
        </div>

        <div className={`lg:col-span-2 border rounded-2xl p-4 shadow-sm space-y-2 ${ui.card}`}>
          <div className={`text-[11px] font-mono ${ui.muted}`}>{routine.opMode.replace('{A}', alliance)}</div>
          <ol className="space-y-1 text-xs sm:text-sm max-h-[420px] overflow-y-auto">
            {timeline.segs.map((s, i) => (
              <li key={i}
                onClick={() => { setPlaying(false); setT(s.t0 + 0.01); }}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${i === index ? 'font-bold text-white' : i < index ? ui.muted : ui.sec}`}
                style={i === index ? { background: color } : {}}>
                {i + 1}. {s.text}
              </li>
            ))}
          </ol>
          <p className={`text-[11px] ${ui.muted}`}>Animation timing is approximate; the real robot follows the same order and points.</p>
        </div>
      </div>

      <div className={`border rounded-2xl p-4 text-xs ${ui.card}`}>
        <button onClick={() => setShowSetup(!showSetup)} className="inline-flex items-center gap-1.5 font-bold">
          <Settings2 className="w-4 h-4" /> Start position on the field ({routine.name}, Red side)
        </button>
        {showSetup && (
          <div className="mt-3 space-y-2">
            <p className={ui.sec}>
              The code only knows moves relative to where the robot is placed. Set where it starts on the Red side
              (inches from the audience-left corner; heading 0° = facing away from the red wall). Blue is mirrored automatically.
            </p>
            <div className="flex flex-wrap gap-2">
              {[['x', 'Across (in)'], ['y', 'From audience wall (in)'], ['h', 'Heading (°)']].map(([k, label]) => (
                <label key={k} className="flex items-center gap-1.5">
                  {label}
                  <input type="number" value={start[k]} onChange={(e) => setStart(k, e.target.value)}
                    className={`w-20 px-2 py-1 rounded-lg border ${ui.input}`} />
                </label>
              ))}
              <button onClick={() => { const ns = { ...starts }; delete ns[routineId]; setStarts(ns); localStorage.setItem('apex30451_v2_auton_starts', JSON.stringify(ns)); }}
                className={`px-3 py-1 rounded-lg border font-bold ${ui.sub}`}>Reset</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

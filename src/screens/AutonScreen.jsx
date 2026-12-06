// AUTON: animation of our three autonomous plays, Red or Blue, with the decisions the robot makes.
// The paths come from the Java autonomous code (src/auton/autonData.js has the numbers).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ROUTINES, P, HIVE, toField, buildTimeline, poseAt, hiveAt } from '../auton/autonData.js';
import { Field, Robot, Hives, ShotTrail, Y, RED, BLUE } from '../components/Field.jsx';
import { Card, Button, Segmented } from '../components/ui.jsx';
import { useLocalSetting } from '../lib/sync.js';

export default function AutonScreen({ arg }) {
  const [alliance, setAlliance] = useState(arg === 'Blue' ? 'Blue' : 'Red');
  const [routineId, setRoutineId] = useState('close');
  const routine = ROUTINES.find((r) => r.id === routineId);
  const [scenario, setScenario] = useState(routine.scenarios[0].id);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [t, setT] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [starts, setStarts] = useLocalSetting('auton_starts', {});
  const svgRef = useRef(null);

  useEffect(() => { if (arg === 'Red' || arg === 'Blue') setAlliance(arg); }, [arg]);

  const start = starts[routineId] || routine.defaultStart;
  const timeline = useMemo(() => buildTimeline(routine, scenario), [routine, scenario]);
  const { index, pose } = poseAt(timeline, t);
  const fp = toField(pose, start, alliance);
  const color = alliance === 'Red' ? RED : BLUE;
  const done = t >= timeline.total - 0.01;
  const hive = hiveAt(routine, timeline, index, t);
  const cellAbs = (key) => {   // Red-frame cell -> field position for our alliance
    const p = { x: HIVE.ours.x, y: HIVE.cellY[key] };
    return alliance === 'Red' ? p : { x: 144 - p.x, y: 144 - p.y };
  };   // small tolerance: the slider can stop a hair short of the end

  const last = useRef(null);
  useEffect(() => {
    if (!playing) { last.current = null; return; }
    let raf;
    const tick = (now) => {
      if (last.current !== null) {
        const dt = ((now - last.current) / 1000) * speed;
        setT((x) => { const nx = x + dt; if (nx >= timeline.total) { setPlaying(false); return timeline.total; } return nx; });
      }
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, timeline.total]);

  const playRoutine = (id) => {
    const r = ROUTINES.find((x) => x.id === id);
    setRoutineId(id); setScenario(r.scenarios[0].id); setT(0); setPlaying(true);
  };
  const pts = useMemo(() => [toField(P.start, start, alliance), ...timeline.segs.filter((s) => s.kind === 'move').map((s) => toField(s.toPose, start, alliance))], [timeline, start, alliance]);
  const donePts = [toField(P.start, start, alliance), ...timeline.segs.filter((s, i) => s.kind === 'move' && i < index).map((s) => toField(s.toPose, start, alliance)), fp];
  const labels = useMemo(() => {
    const seen = new Set(), out = [{ ...toField(P.sp1, start, alliance), label: 'SP1' }];
    timeline.segs.forEach((s) => { if (s.label && !seen.has(s.label)) { seen.add(s.label); out.push({ ...toField(s.toPose, start, alliance), label: s.label }); } });
    return out;
  }, [timeline, start, alliance]);
  const poly = (a) => a.map((p) => `${p.x.toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');

  const onFieldTap = (e) => {
    if (!placing || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svgRef.current.getScreenCTM().inverse());
    let x = Math.min(135, Math.max(9, p.x)), y = Math.min(135, Math.max(9, 144 - p.y));
    if (alliance === 'Blue') { x = 144 - x; y = 144 - y; }
    let st = { ...start, x, y };
    for (let k = 0; k < 3; k++) {   // keep the whole path inside the field
      const f = [P.start, ...timeline.segs.filter((s) => s.kind === 'move').map((s) => s.toPose)].map((q) => toField(q, st, 'Red'));
      const xs = f.map((q) => q.x), ys = f.map((q) => q.y);
      st = { ...st, x: st.x + Math.max(0, 9 - Math.min(...xs)) - Math.max(0, Math.max(...xs) - 135), y: st.y + Math.max(0, 9 - Math.min(...ys)) - Math.max(0, Math.max(...ys) - 135) };
    }
    setStarts({ ...starts, [routineId]: { ...st, x: Math.round(st.x), y: Math.round(st.y) } });
    setPlacing(false); setT(0); setPlaying(true);
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-xl">Autonomous plays</h2>
            <p className="text-sm text-steel">Pick the play agreed with our partner. Paths come from our robot code.</p>
          </div>
          <div className="inline-flex rounded-lg overflow-hidden border border-mist">
            {['Red', 'Blue'].map((a) => (
              <button key={a} onClick={() => { setAlliance(a); setT(0); setPlaying(false); }}
                className="min-h-11 px-5 font-display font-bold text-lg"
                style={alliance === a ? { background: a === 'Red' ? RED : BLUE, color: 'white' } : { background: '#EEF0EF' }}>{a}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {ROUTINES.map((r) => (
            <button key={r.id} onClick={() => playRoutine(r.id)}
              className="min-h-14 px-2 rounded-lg border font-display font-bold leading-tight"
              style={routineId === r.id ? { background: color, borderColor: color, color: 'white' } : { background: '#EEF0EF', borderColor: '#C9CFD3' }}>{r.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {routine.scenarios.map((s) => (
            <button key={s.id} onClick={() => { setScenario(s.id); setT(0); setPlaying(true); }}
              className={`min-h-10 px-3 rounded-full border text-sm font-semibold ${scenario === s.id ? 'bg-ink text-white border-ink' : 'bg-field border-mist'}`}>{s.label}</button>
          ))}
        </div>
      </Card>

      <div className="grid lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-3">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Button style={{ background: color }} onClick={() => { if (done) setT(0); setPlaying(!playing); }}>
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {playing ? 'Pause' : done ? 'Replay' : 'Play'}
            </Button>
            <Button variant="quiet" aria-label="Back to start" onClick={() => { setT(0); setPlaying(false); }}><RotateCcw className="w-4 h-4" /></Button>
            <Button variant="quiet" onClick={() => { setPlaying(false); setT(0); setPlacing(!placing); }}>{placing ? 'Tap the field…' : 'Set start spot'}</Button>
            <input type="range" min="0" max={timeline.total} step="any" value={t} onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} className="flex-1 min-w-[140px]" aria-label="Scrub through the play" />
            <Segmented value={speed} onChange={setSpeed} options={[{ value: 0.5, label: '½×' }, { value: 1, label: '1×' }, { value: 2, label: '2×' }]} />
          </div>
          <Field svgRef={svgRef} onClick={onFieldTap} highlight={placing ? color : null} label={`${alliance} ${routine.name} path`}>
            {placing && <text x="72" y="10" textAnchor="middle" fontSize="6" fontWeight="700" fill={color}>Tap where the robot starts</text>}
            <Hives ours={alliance} up={hive.up} hiveX={HIVE.ours && { ours: HIVE.ours.x, theirs: HIVE.theirs.x }} cellY={HIVE.cellY}
              tipFlash={hive.shot && hive.shot.f >= 0.75 ? cellAbs(hive.shot.cell) : null} />
            <polyline points={poly(pts)} fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 2" opacity="0.45" />
            <polyline points={poly(donePts)} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
            {labels.map((l) => (
              <g key={l.label}>
                <circle cx={l.x} cy={Y(l.y)} r="1.6" fill={color} />
                <text x={l.x > 118 ? l.x - 2.5 : l.x + 2.5} textAnchor={l.x > 118 ? 'end' : 'start'} y={Y(l.y) < 8 ? Y(l.y) + 6 : Y(l.y) - 2.5} fontSize="4.2" fontWeight="700" fill="#1E2328">{l.label}</text>
              </g>
            ))}
            {hive.shot && hive.shot.f < 0.85 && <ShotTrail from={fp} to={cellAbs(hive.shot.cell)} f={hive.shot.f} />}
            <Robot {...fp} color={color} />
          </Field>
          <p className="text-xs text-steel mt-1">
            Hive: the filled cell is UP. This play aims at our cell with AprilTags {HIVE.tags[alliance][routine.firstCell]} first.
            Every shot is drawn as a tip; real results are on the Data tab. Hive and start positions are approximate.
          </p>
        </Card>
        <Card className="lg:col-span-2">
          <p className="text-xs text-steel mb-2">Driver Hub: {routine.opMode.replace('{A}', alliance)}</p>
          <ol className="space-y-1 text-sm max-h-[440px] overflow-y-auto">
            {timeline.segs.map((s, i) => (
              <li key={i} onClick={() => { setPlaying(false); setT(s.t0 + 0.01); }}
                className={`px-3 py-2 rounded-lg cursor-pointer ${i === index ? 'font-semibold text-white' : i < index ? 'text-steel' : ''}`}
                style={i === index ? { background: color } : {}}>
                {i + 1}. {s.text}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

// DATA: what our robot logs say. Overview, shooter, autonomous, replay of a logged run, and a judge demo.
// The numbers come from public/data/robot-data.json (run tools/analyze_logs.py after new practices).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Play, Pause, X, ChevronLeft, ChevronRight, Presentation } from 'lucide-react';
import { useRobotData, shooterByDay, hitRateByDistance, autoFunnel, autoTiming, routineOf, allianceOf, fmtDay, median } from '../lib/robotData.js';
import { ROUTINES, toField } from '../auton/autonData.js';
import { Field, Robot, Y, RED, BLUE } from '../components/Field.jsx';
import { Card, Title, Button, Segmented, Note } from '../components/ui.jsx';
import { useLocalSetting } from '../lib/sync.js';

const INK = '#1E2328';
const POLLEN = '#C99700';

export default function DataScreen() {
  const { data, error } = useRobotData();
  const [view, setView] = useState('overview');
  const [demo, setDemo] = useState(false);
  if (error) return <Card><Note tone="warn">{error}</Note></Card>;
  if (!data) return <Card><p className="text-steel">Loading robot data…</p></Card>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={view} onChange={setView} options={[
          { value: 'overview', label: 'Overview' }, { value: 'shooter', label: 'Shooter' },
          { value: 'auton', label: 'Auton' }, { value: 'replay', label: 'Replay a run' }
        ]} />
        <Button variant="go" onClick={() => setDemo(true)}><Presentation className="w-4 h-4" /> Judge demo</Button>
      </div>
      {view === 'overview' && <Overview data={data} />}
      {view === 'shooter' && <Shooter data={data} />}
      {view === 'auton' && <Auton data={data} />}
      {view === 'replay' && <Replay data={data} />}
      {demo && <JudgeDemo data={data} onClose={() => setDemo(false)} />}
      <p className="text-xs text-steel">Data file made {data.generated.replace('T', ' ')} from the robot's log files.</p>
    </div>
  );
}

function Stat({ value, label, sub }) {
  return (
    <div className="rounded-lg bg-field p-3">
      <div className="font-display font-bold text-3xl leading-tight">{value}</div>
      <div className="text-sm font-semibold">{label}</div>
      {sub && <div className="text-xs text-steel">{sub}</div>}
    </div>
  );
}

function Overview({ data }) {
  const s = data.teleop.sessions;
  const hours = s.reduce((a, x) => a + (x.dur || 0), 0) / 3600;
  const days = new Set(s.map((x) => x.start.slice(0, 10))).size;
  const away = data.autos.filter((r) => routineOf(r.kind) === 'away');
  const f = autoFunnel(away);
  const tip1 = f.steps[1].n;
  const perDay = useMemo(() => {
    const c = {};
    for (const sh of data.teleop.shots) c[sh[0]] = (c[sh[0]] || 0) + 1;
    return Object.keys(c).sort().map((d) => ({ day: fmtDay(d), n: c[d] }));
  }, [data]);
  return (
    <div className="space-y-4">
      <Card>
        <Title sub="Every practice and match the robot writes a log. These are all of them.">This season in numbers</Title>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={data.teleop.shots.length.toLocaleString()} label="Shots logged" sub={`${s.length} sessions on ${days} days`} />
          <Stat value={`${hours.toFixed(0)} h`} label="Robot time logged" sub="flywheel on, recording" />
          <Stat value={data.autos.length} label="Autonomous runs" sub={`${data.autos.filter((r) => r.event).length} at competitions`} />
          <Stat value={f.full ? `${Math.round((100 * tip1) / f.full)}%` : '–'} label="Tip 1 in Away auto" sub={`hive down on return, ${tip1} of ${f.full} runs`} />
        </div>
      </Card>
      <Card>
        <Title sub="Shots the robot logged on each practice or competition day">Practice activity</Title>
        <div className="h-48">
          <ResponsiveContainer>
            <BarChart data={perDay} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E3E7E9" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#5B6670' }} tickLine={false} axisLine={{ stroke: '#C9CFD3' }} minTickGap={16} />
              <YAxis tick={{ fontSize: 12, fill: '#5B6670' }} tickLine={false} axisLine={false} width={42} />
              <Tooltip formatter={(v) => [`${v} shots`, '']} />
              <Bar dataKey="n" fill={INK} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Note>The robot's automatic tip counter does not record tips yet (it shows 0 in almost every run), so tip 1 is read from the hive being down when the robot comes back. Fixing the counter is on the robot-code list.</Note>
    </div>
  );
}

function SmallLine({ title, sub, data, k, unit, color = INK }) {
  return (
    <Card>
      <Title sub={sub}>{title}</Title>
      <div className="h-56">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#E3E7E9" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#5B6670' }} tickLine={false} axisLine={{ stroke: '#C9CFD3' }} minTickGap={16} />
            <YAxis tick={{ fontSize: 12, fill: '#5B6670' }} tickLine={false} axisLine={false} width={42} />
            <Tooltip formatter={(v, n, p) => [`${Number(v).toFixed(k === 'rec' ? 2 : 0)} ${unit}`, `median of ${p.payload.n} shots`]} />
            <Line type="monotone" dataKey={k} stroke={color} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: 'white' }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function Shooter({ data }) {
  const byDay = useMemo(() => shooterByDay(data.teleop.shots), [data]);
  const [ball, setBall] = useState('P');
  const hits = useMemo(() => hitRateByDistance(data.calibration.rows, ball), [data, ball]);
  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-2 gap-4">
        <SmallLine title="Recovery time after each shot" sub="Seconds until the flywheel is back at speed (lower is better)" data={byDay} k="rec" unit="s" />
        <SmallLine title="Speed lost per shot" sub="RPM the flywheel drops when a ball goes through (lower is better)" data={byDay} k="dip" unit="RPM" color={POLLEN} />
      </div>
      <Card>
        <Title sub={`From ${data.calibration.rows.length} calibration shots with a HIT / MISS recorded`}
          right={<Segmented value={ball} onChange={setBall} options={[{ value: 'P', label: 'Pollen' }, { value: 'N', label: 'Nectar' }]} />}>
          Hit rate by distance
        </Title>
        {hits.length === 0 ? <p className="text-steel text-sm">Not enough calibration shots for this ball yet.</p> : (
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={hits} margin={{ top: 8, right: 12, left: 0, bottom: 14 }}>
                <CartesianGrid stroke="#E3E7E9" vertical={false} />
                <XAxis dataKey="band" tick={{ fontSize: 12, fill: '#5B6670' }} tickLine={false} axisLine={{ stroke: '#C9CFD3' }} label={{ value: 'inches from the tag', position: 'insideBottom', offset: -10, fontSize: 11, fill: '#5B6670' }} height={40} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#5B6670' }} tickLine={false} axisLine={false} width={42} unit="%" />
                <Tooltip formatter={(v, n, p) => [`${v}% hits`, `${p.payload.n} shots`]} />
                <Bar dataKey="rate" fill={INK} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}

function Funnel({ f }) {
  return (
    <div className="space-y-2">
      <div className="text-sm text-steel">{f.full} full 30-second runs</div>
      {f.steps.map((s) => {
        const pct = f.full ? Math.round((100 * s.n) / f.full) : 0;
        return (
          <div key={s.label}>
            <div className="flex justify-between text-sm"><span className="font-semibold">{s.label}</span><span>{s.n} ({pct}%)</span></div>
            <div className="h-3 rounded-full bg-field overflow-hidden"><div className="h-full bg-ink rounded-full" style={{ width: `${pct}%` }} /></div>
          </div>
        );
      })}
    </div>
  );
}

function Auton({ data }) {
  const [routine, setRoutine] = useState('away');
  const [scope, setScope] = useState('all');
  const runs = data.autos.filter((r) => routineOf(r.kind) === routine && (scope === 'all' || (scope === 'event' ? r.event : r.early)));
  const f = autoFunnel(runs);
  const t = autoTiming(runs);
  const s = (x) => (x == null ? '–' : `${x.toFixed(1)} s`);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Segmented value={routine} onChange={setRoutine} options={[{ value: 'away', label: 'Away From Flower' }, { value: 'close', label: 'Close To Flower' }, { value: 'simple', label: 'Simple' }]} />
        <Segmented value={scope} onChange={setScope} options={[{ value: 'all', label: 'All runs' }, { value: 'event', label: 'At competitions' }, { value: 'early', label: 'Early-shot test' }]} />
      </div>
      {runs.length === 0 ? <Card><p className="text-steel">No runs for this choice.</p></Card> : (
        <div className="grid lg:grid-cols-2 gap-4">
          <Card><Title sub="Goal: two tips in 30 seconds">Where runs succeed and drop off</Title><Funnel f={f} /></Card>
          <Card>
            <Title sub="Median match time for each step">Timing</Title>
            <div className="grid grid-cols-2 gap-3">
              <Stat value={s(t.firstBall)} label="First ball shot" />
              <Stat value={s(t.back)} label="Back at SP1" />
              <Stat value={s(t.farGate)} label="Far shot starts" />
              <Stat value={s(t.park)} label="Parked" sub={t.park ? `${(30 - t.park).toFixed(1)} s to spare` : ''} />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function Replay({ data }) {
  const runs = useMemo(() => [...data.autos].filter((r) => r.path.length > 5).sort((a, b) => (a.start < b.start ? 1 : -1)), [data]);
  const [id, setId] = useState(runs[0]?.id);
  const run = runs.find((r) => r.id === id) || runs[0];
  const [starts] = useLocalSetting('auton_starts', {});
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = useRef(null);
  const total = run ? run.path[run.path.length - 1][0] : 0;
  useEffect(() => { setT(0); setPlaying(false); }, [id]);
  useEffect(() => {
    if (!playing) { last.current = null; return; }
    let raf;
    const tick = (now) => {
      if (last.current !== null) {
        const dt = (now - last.current) / 1000;   // work out the time step BEFORE last.current changes
        setT((x) => { const nx = x + dt; if (nx >= total) { setPlaying(false); return total; } return nx; });
      }
      last.current = now; raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);
  if (!run) return <Card><p className="text-steel">No runs with a recorded path.</p></Card>;

  const rid = routineOf(run.kind);
  const routine = ROUTINES.find((r) => r.id === rid) || ROUTINES[0];
  const start = starts[routine.id] || routine.defaultStart;
  const alliance = allianceOf(run.kind);
  const color = alliance === 'Red' ? RED : BLUE;
  const pts = run.path.map(([, x, y, h]) => toField({ x, y, h }, start, alliance));
  const i = Math.max(0, run.path.findIndex(([pt]) => pt > t) - 1);
  const cur = i < 0 ? pts[pts.length - 1] : pts[i];
  const poly = (a) => a.map((p) => `${p.x.toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const label = (r) => `${fmtDay(r.start.slice(0, 10))} ${r.start.slice(11, 16)}, ${r.kind.replace(/_/g, ' ')}${r.event ? ' (competition)' : ''}${r.early ? ' (early shot)' : ''}`;

  return (
    <div className="space-y-4">
      <Card>
        <label className="block text-sm text-steel mb-1" htmlFor="run">Pick a logged run</label>
        <select id="run" value={run.id} onChange={(e) => setId(e.target.value)} className="w-full min-h-11 px-3 rounded-lg border border-mist bg-field font-semibold">
          {runs.map((r) => <option key={r.id} value={r.id}>{label(r)}</option>)}
        </select>
        <p className="text-xs text-steel mt-1">Drawn from the robot's own position log (odometry). The start spot comes from the Auton tab.</p>
      </Card>
      <div className="grid lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-3">
          <div className="flex items-center gap-2 mb-2">
            <Button style={{ background: color }} onClick={() => { if (t >= total - 0.01) setT(0); setPlaying(!playing); }}>
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {playing ? 'Pause' : 'Play'}
            </Button>
            <input type="range" min="0" max={total} step="any" value={t} onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} className="flex-1" aria-label="Scrub through the run" />
            <span className="font-display font-bold w-14 text-right">{t.toFixed(1)} s</span>
          </div>
          <Field label={`Replay of ${run.id}`}>
            <polyline points={poly(pts)} fill="none" stroke={color} strokeWidth="1" opacity="0.35" />
            <polyline points={poly(pts.slice(0, i + 1))} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
            {cur && <Robot {...cur} color={color} />}
          </Field>
        </Card>
        <Card className="lg:col-span-2">
          <Title>What happened</Title>
          <ol className="text-sm space-y-1 max-h-96 overflow-y-auto">
            {run.events.map(([et, text], k) => (
              <li key={k} className={`flex gap-3 px-2 py-1 rounded ${et <= t ? '' : 'text-steel'}`}>
                <span className="font-display font-bold w-12 text-right">{et?.toFixed(1)}</span><span>{text}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

// ----- Judge demo: big slides the kids can talk through -----
function JudgeDemo({ data, onClose }) {
  const [i, setI] = useState(0);
  const byDay = shooterByDay(data.teleop.shots);
  const hits = hitRateByDistance(data.calibration.rows, 'P');
  const away = data.autos.filter((r) => routineOf(r.kind) === 'away');
  const f = autoFunnel(away);
  const s = data.teleop.sessions;
  const firstRec = byDay[0]?.rec, lastRec = byDay[byDay.length - 1]?.rec;
  const slides = [
    { title: 'We log everything the robot does', body: (
      <div className="grid grid-cols-2 gap-4">
        <Stat value={data.teleop.shots.length.toLocaleString()} label="shots logged" />
        <Stat value={s.length} label="practice sessions" />
        <Stat value={data.autos.length} label="autonomous runs" />
        <Stat value={data.calibration.rows.length} label="calibration shots, each marked hit or miss" />
      </div>) },
    { title: 'Data made our flywheel recover faster', body: (
      <div>
        <p className="text-lg mb-3">Median time to get back to speed after a shot: <b>{firstRec?.toFixed(2)} s</b> on {byDay[0]?.day}, <b>{lastRec?.toFixed(2)} s</b> on {byDay[byDay.length - 1]?.day}.</p>
        <div className="h-64"><ResponsiveContainer><LineChart data={byDay}><CartesianGrid stroke="#E3E7E9" vertical={false} /><XAxis dataKey="day" minTickGap={20} /><YAxis width={40} /><Tooltip /><Line dataKey="rec" stroke={INK} strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div>
      </div>) },
    { title: 'Our shot table comes from tested shots', body: (
      <div>
        <p className="text-lg mb-3">We shot from many distances and wrote down every hit and miss. The robot picks its speed from the camera distance.</p>
        <div className="h-64"><ResponsiveContainer><BarChart data={hits}><CartesianGrid stroke="#E3E7E9" vertical={false} /><XAxis dataKey="band" /><YAxis width={40} unit="%" domain={[0, 100]} /><Tooltip /><Bar dataKey="rate" fill={INK} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
      </div>) },
    { title: 'Autonomous: aiming for two tips in 30 seconds', body: (
      <div><p className="text-lg mb-3">Away From Flower, all logged runs. Each bar shows how many runs reached that step.</p><Funnel f={f} /></div>) },
    { title: 'What we are improving next', body: (
      <ul className="text-xl space-y-3 list-disc pl-6">
        <li>Opening the gate as soon as the flywheel is ready: first shot about 1.9 s earlier in our test runs.</li>
        <li>More pollen at the flower so the far-side shot has 2+ balls every time.</li>
        <li>Fixing the robot's tip counter so every run records its tips.</li>
      </ul>) }
  ];
  useEffect(() => {
    const k = (e) => { if (e.key === 'ArrowRight') setI((x) => Math.min(slides.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  const sl = slides[i];
  return (
    <div className="fixed inset-0 z-50 bg-paper flex flex-col" role="dialog" aria-modal="true" aria-label="Judge demo">
      <div className="flex items-center justify-between px-6 py-3 border-b border-mist">
        <span className="text-sm text-steel">Apex Warriors 30451: our robot data</span>
        <button onClick={onClose} aria-label="Close demo" className="w-11 h-11 flex items-center justify-center rounded-lg bg-field"><X className="w-5 h-5" /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-8 max-w-4xl w-full mx-auto">
        <h2 className="font-display font-bold text-4xl mb-6">{sl.title}</h2>
        {sl.body}
      </div>
      <div className="flex items-center justify-between px-6 py-4 border-t border-mist">
        <Button variant="quiet" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}><ChevronLeft className="w-5 h-5" /> Back</Button>
        <span className="text-steel">{i + 1} of {slides.length}</span>
        <Button onClick={() => setI(Math.min(slides.length - 1, i + 1))} disabled={i === slides.length - 1}>Next <ChevronRight className="w-5 h-5" /></Button>
      </div>
    </div>
  );
}

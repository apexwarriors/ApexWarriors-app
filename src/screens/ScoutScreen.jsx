// SCOUT: one report per robot per match, the list of reports, and the pick list.
import React, { useMemo, useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Ban } from 'lucide-react';
import { useEvent } from '../lib/events.js';
import { useList, useDoc } from '../lib/sync.js';
import { useSchedule } from '../lib/schedule.js';
import { POINTS, EMPTY_REPORT, autoPoints, teleopPoints, totalPoints, teamSummaries } from '../lib/scoring.js';
import { Card, Title, Button, Stepper, Toggle, Segmented, Note } from '../components/ui.jsx';

export default function ScoutScreen() {
  const [view, setView] = useState('new');
  const [reports, api] = useList('scouting');
  return (
    <div className="space-y-4">
      <Segmented value={view} onChange={setView} options={[
        { value: 'new', label: 'New report' },
        { value: 'list', label: `Reports (${reports.length})` },
        { value: 'pick', label: 'Pick list' }
      ]} />
      {view === 'new' && <NewReport api={api} />}
      {view === 'list' && <ReportList reports={reports} api={api} />}
      {view === 'pick' && <PickList reports={reports} />}
    </div>
  );
}

function NewReport({ api }) {
  const { code: eventCode } = useEvent();
  const sched = useSchedule(eventCode);
  const [r, setR] = useState(EMPTY_REPORT);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const set = (k) => (v) => setR({ ...r, [k]: v });
  // "12", "Q12" or "Match 12" all find match 12; start with P for a playoff ("P3")
  const typed = String(r.match || '').trim();
  const typedNum = parseInt(typed.replace(/\D/g, ''), 10);
  const match = typed && sched.matches.find((m) => m.playoff === /^p/i.test(typed) && (m.playoff ? m.key.startsWith('P' + typedNum + '-') || m.num === typedNum : m.num === typedNum));
  const matchTeams = match ? [...match.red.map((n) => [n, 'Red']), ...match.blue.map((n) => [n, 'Blue'])] : [];

  const submit = () => {
    const team = String(r.team).replace(/\D/g, '');
    if (!team) { setError('Enter the team number first.'); window.scrollTo(0, 0); return; }
    const report = { ...r, team, match: String(r.match).toUpperCase(), event: eventCode, auto: autoPoints(r), teleop: teleopPoints(r), total: totalPoints(r) };
    api.add(report);
    setSaved(`Saved team ${team}, ${report.match || 'no match #'}: ${report.total} pts.`);
    setError('');
    setR({ ...EMPTY_REPORT, match: r.match });   // same match, next robot
    window.scrollTo(0, 0);
  };

  return (
    <div className="space-y-3">
      {saved && <Note tone="good">{saved}</Note>}
      {error && <Note tone="bad">{error}</Note>}
      <Card>
        <Title>Match and team</Title>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="text-sm text-steel">Match</span>
            <input value={r.match} onChange={(e) => set('match')(e.target.value.toUpperCase())} placeholder="12"
              className="w-full min-h-12 px-3 rounded-lg border border-mist bg-field font-display font-bold text-xl" /></label>
          <label className="block"><span className="text-sm text-steel">Team number</span>
            <input value={r.team} onChange={(e) => set('team')(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="23590"
              className="w-full min-h-12 px-3 rounded-lg border border-mist bg-field font-display font-bold text-xl" /></label>
        </div>
        {matchTeams.length > 0 && (
          <div className="mt-3">
            <p className="text-sm text-steel mb-1">Teams in {match.label}: tap one</p>
            <div className="grid grid-cols-4 gap-2">
              {matchTeams.map(([n, a]) => (
                <button key={n} onClick={() => setR({ ...r, team: String(n), alliance: a })}
                  className={`min-h-12 rounded-lg font-display font-bold text-lg text-white ${a === 'Red' ? 'bg-red' : 'bg-blue'} ${String(n) === String(r.team) ? 'ring-4 ring-pollen' : ''}`}>{n}</button>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <Title sub={`${autoPoints(r)} pts`}>Autonomous (first 30 s)</Title>
        <div className="grid grid-cols-2 gap-2 mb-1">
          <Toggle label="Left start" on={r.autoLeave} onChange={set('autoLeave')} points={POINTS.leave} />
          <Toggle label="Parked" on={r.autoPark} onChange={set('autoPark')} points={POINTS.autoPark} />
        </div>
        <Stepper label="Hive tips" value={r.autoTips} onChange={set('autoTips')} points={POINTS.tip} max={6} />
        <Stepper label="Flower" value={r.autoFlowers} onChange={set('autoFlowers')} points={POINTS.flower} />
        <Stepper label="Bottom nectar" value={r.autoNectar} onChange={set('autoNectar')} points={POINTS.nectar} />
        <Stepper label="Garden" value={r.autoGarden} onChange={set('autoGarden')} points={POINTS.garden} />
      </Card>

      <Card>
        <Title sub={`${teleopPoints(r)} pts`}>Driver control and endgame</Title>
        <Stepper label="Hive tips" value={r.tips} onChange={set('tips')} points={POINTS.tip} max={20} />
        <Stepper label="Flower" value={r.flowers} onChange={set('flowers')} points={POINTS.flower} />
        <Stepper label="Bottom nectar" value={r.nectar} onChange={set('nectar')} points={POINTS.nectar} />
        <Stepper label="Garden" value={r.garden} onChange={set('garden')} points={POINTS.garden} />
        <div className="mt-2"><Toggle label="Parked at the end" on={r.endPark} onChange={set('endPark')} points={POINTS.endPark} /></div>
      </Card>

      <Card>
        <Title>How did they play?</Title>
        <p className="text-sm text-steel mb-1">Shooting</p>
        <Segmented value={r.shooting} onChange={set('shooting')} options={[{ value: 'good', label: 'Accurate' }, { value: 'ok', label: 'Some misses' }, { value: 'poor', label: 'Mostly missed' }, { value: '', label: 'Did not shoot' }]} />
        <div className="grid grid-cols-2 gap-2 mt-3">
          <Toggle label="Played defense" on={r.defense} onChange={set('defense')} />
          <Toggle label="Broke down" on={r.broke} onChange={set('broke')} />
          <Toggle label="Swarm RP" on={r.swarmRP} onChange={set('swarmRP')} />
          <Toggle label="Pollinator RP" on={r.pollinatorRP} onChange={set('pollinatorRP')} />
        </div>
        <textarea value={r.notes} onChange={(e) => set('notes')(e.target.value)} rows={2} placeholder="Notes: fast intake, shoots from far, tips over…"
          className="w-full mt-3 px-3 py-2 rounded-lg border border-mist bg-field" />
      </Card>

      <div className="sticky bottom-20 md:bottom-4 z-10">
        <Button variant="go" className="w-full !min-h-14 text-lg shadow-lg" onClick={submit}>Save report ({totalPoints(r)} pts)</Button>
      </div>
    </div>
  );
}

function ReportList({ reports, api }) {
  const [filter, setFilter] = useState('');
  const shown = reports.filter((r) => !filter || String(r.team).includes(filter) || String(r.match).includes(filter.toUpperCase()));
  return (
    <Card>
      <Title right={<input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find team or match" className="w-40 min-h-10 px-3 rounded-lg border border-mist bg-field text-sm" />}>Reports</Title>
      {shown.length === 0 && <p className="text-steel">No reports yet.</p>}
      <div className="divide-y divide-mist/70">
        {shown.map((r) => (
          <div key={r.id} className="py-2 flex items-center justify-between gap-3">
            <div>
              <div className="font-display font-bold text-lg">Team {r.team} <span className="text-steel font-semibold text-base">{r.match}</span></div>
              <div className="text-sm text-steel">Auto {r.auto}, driver {r.teleop}, total <b className="text-ink">{r.total}</b>{r.broke ? ', broke down' : ''}{r.notes ? `. ${r.notes}` : ''}</div>
            </div>
            <button aria-label="Delete report" onClick={() => window.confirm(`Delete the report for team ${r.team} ${r.match}?`) && api.remove(r.id)}
              className="w-11 h-11 flex items-center justify-center rounded-lg text-steel hover:text-brand"><Trash2 className="w-5 h-5" /></button>
          </div>
        ))}
      </div>
    </Card>
  );
}

function PickList({ reports }) {
  const { code: eventCode } = useEvent();
  const [sort, setSort] = useState('total');
  const [pick, setPick] = useDoc('picklist', { order: [], dnp: [] });
  const rows = useMemo(() => teamSummaries(reports.filter((r) => !r.event || r.event === eventCode)), [reports, eventCode]);
  const sorted = [...rows].sort((a, b) => b[sort] - a[sort]);
  const order = pick.order || [];
  const dnp = pick.dnp || [];
  const move = (team, d) => {
    const o = [...order]; const i = o.indexOf(team); const j = i + d;
    if (i < 0 || j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]]; setPick({ ...pick, order: o });
  };
  const add = (team) => !order.includes(team) && setPick({ ...pick, order: [...order, team] });
  const drop = (team) => setPick({ ...pick, order: order.filter((t) => t !== team) });
  const toggleDnp = (team) => setPick({ ...pick, dnp: dnp.includes(team) ? dnp.filter((t) => t !== team) : [...dnp, team] });
  const byTeam = Object.fromEntries(rows.map((r) => [r.team, r]));

  return (
    <div className="space-y-4">
      <Card>
        <Title sub="Synced: the drive coach sees the same list.">Our pick order</Title>
        {order.length === 0 && <p className="text-steel text-sm">Add teams from the table below.</p>}
        <ol className="space-y-1">
          {order.map((t, i) => (
            <li key={t} className="flex items-center gap-2 bg-field rounded-lg px-2 py-1">
              <span className="font-display font-bold text-xl w-8 text-center">{i + 1}</span>
              <span className="font-display font-bold text-xl flex-1">{t}<span className="text-sm text-steel font-sans font-normal ml-2">{byTeam[t] ? `${byTeam[t].total.toFixed(0)} pts avg` : 'not scouted'}</span></span>
              <button aria-label="Move up" onClick={() => move(t, -1)} className="w-10 h-10 flex items-center justify-center"><ArrowUp className="w-5 h-5" /></button>
              <button aria-label="Move down" onClick={() => move(t, 1)} className="w-10 h-10 flex items-center justify-center"><ArrowDown className="w-5 h-5" /></button>
              <button aria-label="Remove" onClick={() => drop(t)} className="w-10 h-10 flex items-center justify-center text-steel"><Trash2 className="w-5 h-5" /></button>
            </li>
          ))}
        </ol>
      </Card>
      <Card>
        <Title sub={`From ${reports.length} reports at ${eventCode}. Averages per match.`}
          right={<Segmented value={sort} onChange={setSort} options={[{ value: 'total', label: 'Total' }, { value: 'auto', label: 'Auto' }, { value: 'tips', label: 'Tips' }]} />}>
          All scouted teams
        </Title>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-steel">
              <th className="py-1 pr-2">Team</th><th className="pr-2">Reports</th><th className="pr-2">Total</th><th className="pr-2">Auto</th><th className="pr-2">Tips</th><th className="pr-2">Parks</th><th></th>
            </tr></thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.team} className={`border-t border-mist/70 ${dnp.includes(r.team) ? 'opacity-50 line-through' : ''}`}>
                  <td className="py-2 pr-2 font-display font-bold text-lg">{r.team}</td>
                  <td className="pr-2">{r.n}{r.broke ? `, ${r.broke} breakdown` : ''}</td>
                  <td className="pr-2 font-semibold">{r.total.toFixed(0)}</td>
                  <td className="pr-2">{r.auto.toFixed(0)}</td>
                  <td className="pr-2">{r.tips.toFixed(1)}</td>
                  <td className="pr-2">{Math.round(r.park * 100)}%</td>
                  <td className="text-right whitespace-nowrap">
                    <Button variant="quiet" className="!min-h-9 !px-2" onClick={() => add(r.team)} disabled={order.includes(r.team)}>Add</Button>
                    <button aria-label="Do not pick" onClick={() => toggleDnp(r.team)} className="w-9 h-9 inline-flex items-center justify-center text-steel"><Ban className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="text-steel text-sm">No reports for this event yet.</p>}
        </div>
      </Card>
    </div>
  );
}

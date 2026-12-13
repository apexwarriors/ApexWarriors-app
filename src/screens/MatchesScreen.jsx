// MATCHES: the live schedule for the event (from FTCScout), our matches first.
import React, { useState } from 'react';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { TEAM, SEASON } from '../config/team.js';
import { useEvent } from '../lib/events.js';
import EventPicker from '../components/EventPicker.jsx';
import TeamCard from '../components/TeamCard.jsx';
import ProgressCard from '../components/ProgressCard.jsx';
import { useTeamStats, useTeamNames, allianceStrength, links } from '../lib/teamStats.js';
import { useSchedule, ourAlliance } from '../lib/schedule.js';
import { ageText } from '../lib/ftcscout.js';
import { useList } from '../lib/sync.js';
import { Card, Title, Button, Note, Segmented } from '../components/ui.jsx';

const time = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'TBD');

export default function MatchesScreen({ go }) {
  const { code: eventCode } = useEvent();
  const [show, setShow] = useState('ours');
  const sched = useSchedule(eventCode);
  const stats = useTeamStats(eventCode);
  const names = useTeamNames(eventCode);
  const [card, setCard] = useState(null); // { n, side }
  const [notes, notesApi] = useList('matchNotes');
  const list = show === 'ours' ? sched.ours : sched.matches;
  const refreshAll = () => { sched.refresh(); stats.refresh(); };

  return (
    <div className="space-y-4">
      <Card>
        <Title
          sub={sched.at ? `Updated ${ageText(sched.at)}${sched.live ? '' : ' (saved copy)'}. Refreshes every minute when there is signal.` : 'Not loaded yet.'}
          right={<Button variant="quiet" onClick={refreshAll} disabled={sched.busy} aria-label="Refresh schedule"><RefreshCw className={`w-4 h-4 ${sched.busy ? 'animate-spin' : ''}`} /> Refresh</Button>}>
          Schedule
        </Title>
        {sched.changed && <div className="mb-2"><Note tone="warn">The schedule changed since you last looked.</Note></div>}
        {sched.message && <div className="mb-2"><Note>{sched.message}</Note></div>}
        <div className="mb-3 max-w-md"><EventPicker /></div>
        <p className="text-sm text-steel mb-3">Tap any team number to see its rank, record and OPR (about how many points it adds to its alliance), with links for more. <button type="button" onClick={() => go('math')} className="font-semibold text-blue underline">How are these calculated?</button></p>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={show} onChange={setShow} options={[{ value: 'ours', label: `Our matches (${sched.ours.length})` }, { value: 'all', label: `All (${sched.matches.length})` }, { value: 'rank', label: 'Rankings' }]} />
          <a className="inline-flex items-center gap-1 text-sm font-semibold text-blue" target="_blank" rel="noreferrer"
            href={`https://ftc-events.firstinspires.org/${SEASON}/${eventCode}/qualifications`}>
            <ExternalLink className="w-4 h-4" /> Official FIRST page
          </a>
          <a className="inline-flex items-center gap-1 text-sm font-semibold text-blue" target="_blank" rel="noreferrer" href={links.firstRankings(eventCode)}>
            <ExternalLink className="w-4 h-4" /> Rankings (FIRST)
          </a>
          <a className="inline-flex items-center gap-1 text-sm font-semibold text-blue" target="_blank" rel="noreferrer" href={links.scoutRankings(eventCode)}>
            <ExternalLink className="w-4 h-4" /> Rankings and OPR (FTCScout)
          </a>
        </div>
      </Card>

      {show === 'rank' ? <div className="space-y-4"><ProgressCard matches={sched.matches} stats={stats.map} /><Rankings map={stats.map} names={names} at={stats.at} openTeam={(n) => setCard({ n })} /></div> : (
      <div className="space-y-2">
        {list.length === 0 && <Card><p className="text-steel">No matches to show.</p></Card>}
        {list.map((m) => <MatchRow key={m.key} m={m} isNext={sched.next?.key === m.key} go={go} stats={stats.map} names={names} openTeam={(n, side) => setCard({ n, side })}
          note={notes.find((n) => n.matchKey === `${eventCode}:${m.key}`)} notesApi={notesApi} eventCode={eventCode} />)}
      </div>
      )}
      {card && <TeamCard n={card.n} name={names[card.n]} side={card.side} s={stats.map[card.n]} matches={sched.matches} stats={stats.map} eventCode={eventCode} onClose={() => setCard(null)} />}
    </div>
  );
}

function MatchRow({ m, isNext, go, note, notesApi, eventCode, stats, names, openTeam }) {
  const al = ourAlliance(m);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note?.text || '');
  const t = (side) => (n) => {
    const s = stats[n];
    return (
      <button key={n} type="button" onClick={() => openTeam(n, side)} aria-label={`Team ${n} details`}
        className="w-full text-left rounded-md px-1.5 py-1 hover:bg-white/60 active:bg-white">
        <span className="flex items-baseline gap-1.5 min-w-0">
          <span className={`leading-tight shrink-0 ${n === TEAM.number ? 'underline decoration-2 underline-offset-2' : ''}`}>{n}</span>
          {names[n] && <span className="truncate text-sm font-sans font-semibold text-ink/80" title={names[n]}>{names[n]}</span>}
        </span>
        <span className="block text-[11px] font-sans font-normal text-ink/70 leading-tight">
          {s?.played ? `#${s.rank} · OPR ${Math.round(s.opr)}` : 'tap for info'}
        </span>
      </button>
    );
  };
  const redStr = allianceStrength(m.red, stats), blueStr = allianceStrength(m.blue, stats);
  const save = () => {
    if (note) notesApi.update(note.id, { text });
    else if (text.trim()) notesApi.add({ matchKey: `${eventCode}:${m.key}`, text });
    setEditing(false);
  };
  return (
    <div className={`bg-paper rounded-xl border p-3 ${isNext ? 'border-pollen ring-2 ring-pollen/60' : 'border-mist/70'}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <span className="font-display font-bold text-2xl">{m.label}</span>
          <span className="text-sm text-steel">{time(m.time)}</span>
          {isNext && <span className="text-xs font-bold bg-pollen px-2 py-0.5 rounded-md">Our next</span>}
        </div>
        {m.played && m.redScore != null && (
          <span className="font-display font-bold text-lg"><span className="text-red">{m.redScore}</span> : <span className="text-blue">{m.blueScore}</span></span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2 font-display font-semibold text-lg">
        <div className="rounded-lg bg-red/10 p-1 text-red min-w-0 divide-y divide-red/15">{m.red.map(t('Red'))}</div>
        <div className="rounded-lg bg-blue/10 p-1 text-blue min-w-0 divide-y divide-blue/15">{m.blue.map(t('Blue'))}</div>
      </div>
      {!m.played && redStr != null && blueStr != null && (
        <p className="mt-1.5 text-sm text-steel">
          Strength (sum of OPR): <span className="font-semibold text-red">Red {redStr}</span> vs <span className="font-semibold text-blue">Blue {blueStr}</span>
          {Math.abs(redStr - blueStr) < 15 ? ' · close match' : redStr > blueStr ? ' · Red favored' : ' · Blue favored'}
        </p>
      )}
      {al && (
        <div className="mt-2 flex flex-wrap gap-2 items-center">
          {!m.played && <Button variant={al === 'Red' ? 'red' : 'blue'} onClick={() => go('auton', al)}>Auton plays ({al})</Button>}
          <Button variant="quiet" onClick={() => setEditing(!editing)}>{note ? 'Edit note' : 'Add note'}</Button>
          {note && !editing && <span className="text-sm text-steel">{note.text}</span>}
        </div>
      )}
      {editing && (
        <div className="mt-2 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Plan with partner, what happened…" className="flex-1 min-h-11 px-3 rounded-lg border border-mist bg-field" />
          <Button onClick={save}>Save note</Button>
        </div>
      )}
    </div>
  );
}

// LIVE RANKINGS at this event (from FTCScout), best first. Our row is highlighted.
function Rankings({ map, names = {}, at, openTeam }) {
  const rows = Object.entries(map).map(([n, s]) => ({ n: Number(n), ...s }))
    .sort((a, b) => (a.rank || 999) - (b.rank || 999) || a.n - b.n);
  const ranked = rows.filter((r) => r.played > 0);
  const waiting = rows.filter((r) => !r.played);
  if (!rows.length) return <Card><p className="text-steel">No rankings yet. They appear after the first matches are played.</p></Card>;
  return (
    <Card>
      <Title sub={`${at ? `Updated ${ageText(at)}. ` : ''}Refreshes every minute when there is signal. Tap a team for details.`}>Live rankings</Title>
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs text-steel border-b border-mist">
              <th className="py-2 px-1 font-semibold">Rank</th>
              <th className="py-2 px-1 font-semibold">Team</th>
              <th className="py-2 px-1 font-semibold">W-L-T</th>
              <th className="py-2 px-1 font-semibold text-right">RP</th>
              <th className="py-2 px-1 font-semibold text-right">OPR</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((r) => (
              <tr key={r.n} onClick={() => openTeam(r.n)}
                className={`border-b border-mist/50 cursor-pointer ${r.n === TEAM.number ? 'bg-pollen/40 font-semibold' : 'hover:bg-field'}`}>
                <td className="py-2 px-1 font-display font-bold text-lg">#{r.rank}</td>
                <td className="py-2 px-1">
                  <div className="font-display font-semibold text-lg leading-tight">{r.n}{r.n === TEAM.number && <span className="ml-2 text-xs font-sans">us</span>}</div>
                  {names[r.n] && <div className="text-xs text-steel leading-tight">{names[r.n]}</div>}
                </td>
                <td className="py-2 px-1">{r.wins}-{r.losses}-{r.ties}</td>
                <td className="py-2 px-1 text-right">{r.rp}</td>
                <td className="py-2 px-1 text-right">{r.opr != null ? Math.round(r.opr) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {waiting.length > 0 && (
        <p className="mt-3 text-sm text-steel">Not played yet: {waiting.map((r) => r.n).join(', ')}</p>
      )}
      <p className="mt-2 text-xs text-steel">RP = ranking points (they decide the rank). OPR = about how many points a team adds to its alliance.</p>
    </Card>
  );
}

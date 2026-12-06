// MATCHES: the live schedule for the event (from FTCScout), our matches first.
import React, { useState } from 'react';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { TEAM, EVENT, SEASON } from '../config/team.js';
import { useSchedule, ourAlliance } from '../lib/schedule.js';
import { ageText } from '../lib/ftcscout.js';
import { useLocalSetting, useList } from '../lib/sync.js';
import { Card, Title, Button, Note, Segmented } from '../components/ui.jsx';

const time = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'TBD');

export default function MatchesScreen({ go }) {
  const [eventCode, setEventCode] = useLocalSetting('event', EVENT.code);
  const [draft, setDraft] = useState(eventCode);
  const [show, setShow] = useState('ours');
  const sched = useSchedule(eventCode);
  const [notes, notesApi] = useList('matchNotes');
  const list = show === 'ours' ? sched.ours : sched.matches;

  return (
    <div className="space-y-4">
      <Card>
        <Title
          sub={sched.at ? `Updated ${ageText(sched.at)}${sched.live ? '' : ' (saved copy)'}. Refreshes every minute when there is signal.` : 'Not loaded yet.'}
          right={<Button variant="quiet" onClick={sched.refresh} disabled={sched.busy} aria-label="Refresh schedule"><RefreshCw className={`w-4 h-4 ${sched.busy ? 'animate-spin' : ''}`} /> Refresh</Button>}>
          Schedule
        </Title>
        {sched.changed && <div className="mb-2"><Note tone="warn">The schedule changed since you last looked.</Note></div>}
        {sched.message && <div className="mb-2"><Note>{sched.message}</Note></div>}
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={show} onChange={setShow} options={[{ value: 'ours', label: `Our matches (${sched.ours.length})` }, { value: 'all', label: `All (${sched.matches.length})` }]} />
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); setEventCode(draft.trim().toUpperCase()); }}>
            <label htmlFor="ev" className="text-sm text-steel">Event code</label>
            <input id="ev" value={draft} onChange={(e) => setDraft(e.target.value.toUpperCase())} className="w-32 min-h-10 px-2 rounded-lg border border-mist bg-field font-semibold" />
            {draft !== eventCode && <Button variant="quiet" type="submit">Use</Button>}
          </form>
          <a className="inline-flex items-center gap-1 text-sm font-semibold text-blue" target="_blank" rel="noreferrer"
            href={`https://ftc-events.firstinspires.org/${SEASON}/${eventCode}/qualifications`}>
            <ExternalLink className="w-4 h-4" /> Official FIRST page
          </a>
        </div>
      </Card>

      <div className="space-y-2">
        {list.length === 0 && <Card><p className="text-steel">No matches to show.</p></Card>}
        {list.map((m) => <MatchRow key={m.key} m={m} isNext={sched.next?.key === m.key} go={go}
          note={notes.find((n) => n.matchKey === `${eventCode}:${m.key}`)} notesApi={notesApi} eventCode={eventCode} />)}
      </div>
    </div>
  );
}

function MatchRow({ m, isNext, go, note, notesApi, eventCode }) {
  const al = ourAlliance(m);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note?.text || '');
  const t = (n) => <span key={n} className={n === TEAM.number ? 'underline decoration-2 underline-offset-2' : ''}>{n}</span>;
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
        <div className="rounded-lg bg-red/10 px-3 py-1.5 text-red space-x-3">{m.red.map(t)}</div>
        <div className="rounded-lg bg-blue/10 px-3 py-1.5 text-blue space-x-3">{m.blue.map(t)}</div>
      </div>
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

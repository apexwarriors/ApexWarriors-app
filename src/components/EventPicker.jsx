// EVENT PICKER: choose the event from your team's list (no codes to remember).
import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useEvent, chooseEvent, refreshEvents, statusOf, dateText, pickActive } from '../lib/events.js';
import { Button } from './ui.jsx';

const BADGE = { now: ['Today', 'bg-leaf text-white'], upcoming: ['Coming up', 'bg-pollen'], past: ['Done', 'bg-field text-steel'] };

// The dropdown on its own (also used on the Setup screen, before the team is saved)
export function EventSelect({ list, value, onChange, id = 'event-pick' }) {
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const auto = list.find((e) => e.code === pickActive(list));
  const upcoming = list.filter((e) => statusOf(e) !== 'past');
  const past = list.filter((e) => statusOf(e) === 'past').reverse();
  const known = value === 'auto' || list.some((e) => e.code === value);
  const label = (e) => `${dateText(e) ? dateText(e) + ': ' : ''}${e.name}`;
  const box = 'w-full min-h-11 px-3 rounded-lg border border-mist bg-paper text-base';
  return (
    <div className="space-y-2">
      <select id={id} className={box} value={typing ? '__type' : value}
        onChange={(e) => { if (e.target.value === '__type') { setTyping(true); } else { setTyping(false); onChange(e.target.value); } }}>
        <option value="auto">Automatic{auto ? `: ${auto.name}` : ' (today or next event)'}</option>
        {upcoming.length > 0 && <optgroup label="Today and coming up">{upcoming.map((e) => <option key={e.code} value={e.code}>{label(e)}</option>)}</optgroup>}
        {past.length > 0 && <optgroup label="Done">{past.map((e) => <option key={e.code} value={e.code}>{label(e)}</option>)}</optgroup>}
        {!known && value && <option value={value}>Typed code: {value}</option>}
        <option value="__type">Another event (type its code)</option>
      </select>
      {typing && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { onChange(draft.trim().toUpperCase()); setTyping(false); setDraft(''); } }}>
          <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value.toUpperCase())} placeholder="e.g. USMIOCLT" className={box} />
          <Button type="submit" disabled={!draft.trim()}>Use</Button>
        </form>
      )}
    </div>
  );
}

// The full picker used inside the app (follows the shared current event)
export default function EventPicker() {
  const ev = useEvent();
  const st = statusOf(ev.event);
  const badge = BADGE[st];
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="event-pick" className="text-sm font-semibold">Event</label>
        <button type="button" onClick={refreshEvents} disabled={ev.loading} className="inline-flex items-center gap-1 text-sm font-semibold text-blue disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${ev.loading ? 'animate-spin' : ''}`} /> Update list
        </button>
      </div>
      <EventSelect list={ev.list} value={ev.mode === 'auto' ? 'auto' : ev.code} onChange={chooseEvent} />
      <div className="flex flex-wrap items-center gap-2 text-sm text-steel">
        {badge && <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${badge[1]}`}>{badge[0]}</span>}
        <span>{[ev.event.name !== ev.code ? ev.code : '', dateText(ev.event), ev.event.place].filter(Boolean).join(' · ')}</span>
      </div>
      {ev.list.length === 0 && !ev.loading && (
        <p className="text-sm text-steel">{ev.error ? `${ev.error}. ` : ''}Your events show here once FTCScout lists them. You can also type a code.</p>
      )}
    </div>
  );
}

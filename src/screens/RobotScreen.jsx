// ROBOT: pre-match checklist and battery tracker (both synced to the team).
import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useDoc } from '../lib/sync.js';
import { Card, Title, Button, Toggle, Segmented } from '../components/ui.jsx';

// Edit this list to change the checklist for everyone
const CHECKLIST = [
  'Fresh battery in (13.0 V or more) and strapped down',
  'Battery cable and power switch: tight, switch ON',
  'Control Hub and Expansion Hub lights: green',
  'Driver Hub connected to our robot (APEX Wi-Fi name)',
  'Right autonomous chosen for our alliance colour and start spot',
  'Robot placed on the start mark, square to the wall',
  'Preloads in (4 pollen), gate closed',
  'Limelight lens clean, camera light on',
  'Intake and flywheel clear, nothing loose',
  'Gamepads: GP1 drive, GP2 shooter, both responding'
];

const STATUS = ['Charged', 'In robot', 'Used', 'Charging'];

export default function RobotScreen() {
  return (
    <div className="space-y-4">
      <Checklist />
      <Batteries />
    </div>
  );
}

function Checklist() {
  const [state, setState] = useDoc('checklist', { done: [], match: '' });
  const done = state.done || [];
  const toggle = (i) => setState({ ...state, done: done.includes(i) ? done.filter((x) => x !== i) : [...done, i] });
  const all = done.length === CHECKLIST.length;
  return (
    <Card>
      <Title sub={all ? 'Everything checked. Good to queue.' : `${done.length} of ${CHECKLIST.length} done`}
        right={<Button variant="quiet" onClick={() => setState({ done: [], match: state.match })}>Start over</Button>}>
        Before every match
      </Title>
      <label className="flex items-center gap-2 mb-3 text-sm text-steel">For match
        <input value={state.match || ''} onChange={(e) => setState({ ...state, match: e.target.value.toUpperCase() })} placeholder="Q12"
          className="w-24 min-h-10 px-2 rounded-lg border border-mist bg-field font-semibold text-ink" />
      </label>
      <div className="space-y-2">
        {CHECKLIST.map((text, i) => <Toggle key={i} label={text} on={done.includes(i)} onChange={() => toggle(i)} />)}
      </div>
    </Card>
  );
}

function Batteries() {
  const [packs, setPacks] = useDoc('batteries', [1, 2, 3, 4].map((n) => ({ id: n, name: `Pack ${n}`, volts: '', status: 'Charged', note: '' })));
  const [name, setName] = useState('');
  const update = (id, patch) => setPacks(packs.map((p) => (p.id === id ? { ...p, ...patch, at: Date.now() } : p)));
  const best = [...packs].filter((p) => p.status === 'Charged' && parseFloat(p.volts)).sort((a, b) => parseFloat(b.volts) - parseFloat(a.volts))[0];
  return (
    <Card>
      <Title sub={best ? `Use next: ${best.name} (${best.volts} V)` : 'Enter voltages to see which pack to use next.'}>Batteries</Title>
      <div className="space-y-2">
        {packs.map((p) => (
          <div key={p.id} className={`rounded-lg border p-3 ${best?.id === p.id ? 'border-pollen ring-2 ring-pollen/50' : 'border-mist'}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display font-bold text-lg w-20">{p.name}</span>
              <label className="flex items-center gap-1 text-sm">
                <input value={p.volts} inputMode="decimal" onChange={(e) => update(p.id, { volts: e.target.value })} placeholder="13.2"
                  className="w-20 min-h-10 px-2 rounded-lg border border-mist bg-field font-semibold" aria-label={`${p.name} voltage`} /> V
              </label>
              <Segmented value={p.status} onChange={(v) => update(p.id, { status: v })} options={STATUS.map((s) => ({ value: s, label: s }))} />
              <button aria-label={`Remove ${p.name}`} onClick={() => window.confirm(`Remove ${p.name}?`) && setPacks(packs.filter((x) => x.id !== p.id))}
                className="ml-auto w-10 h-10 flex items-center justify-center text-steel"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
      <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { setPacks([...packs, { id: Date.now(), name: name.trim(), volts: '', status: 'Charged' }]); setName(''); } }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New pack name" className="flex-1 min-w-0 min-h-11 px-3 rounded-lg border border-mist bg-field" />
        <Button variant="quiet" type="submit"><Plus className="w-4 h-4" /> Add pack</Button>
      </form>
    </Card>
  );
}

// ============================================================================
// TEAM SHARE window
//  1. Team sync: join the team's shared space (scan a teammate's QR or type the code)
//  2. QR backup: send one scouting report by QR (works with no signal at all)
//  3. Backup file: save / load everything as one file
//  4. Install the app on a new device
// ============================================================================
import React, { useState } from 'react';
import { X, QrCode, Camera, Download, Upload } from 'lucide-react';
import { Button, Note } from './ui.jsx';
import { QrImage, QrScanner } from './QR.jsx';
import { CLOUD_READY, useSyncStatus, joinSpace, leaveSpace, newSpaceCode, isValidCode, useList, useDoc, LIST_NAMES, DOC_NAMES } from '../lib/sync.js';
import { BUILD } from '../lib/updates.js';

const TAG = 'a30451v2';

export default function TeamShare({ onClose }) {
  const s = useSyncStatus();
  const [view, setView] = useState('main');
  const [msg, setMsg] = useState(null);
  const [typed, setTyped] = useState('');
  const [scouting, scoutApi] = useList('scouting');
  const [notes, notesApi] = useList('matchNotes');
  const [picklist, setPicklist] = useDoc('picklist', null);
  const [checklist, setChecklist] = useDoc('checklist', null);
  const [batteries, setBatteries] = useDoc('batteries', null);
  const appUrl = window.location.origin + window.location.pathname;

  const join = async (code) => {
    try { await joinSpace(code); setMsg({ tone: 'good', text: 'Joined team sync. Data now syncs whenever this device has signal.' }); setView('main'); }
    catch (e) { setMsg({ tone: 'bad', text: e.message }); }
  };

  const onScan = (text) => {
    setView('main');
    try {
      const p = JSON.parse(text);
      if (p[TAG] !== 1) throw new Error();
      if (p.t === 'join') return join(p.code);
      if (p.t === 'scout') {
        const n = scoutApi.merge([p.d]);
        return setMsg({ tone: 'good', text: n ? `Added scouting report for team ${p.d.team}.` : 'This device already has that report.' });
      }
      throw new Error();
    } catch {
      if (isValidCode(text)) return join(text);
      setMsg({ tone: 'bad', text: 'That QR code is not from the Apex app.' });
    }
  };

  const exportFile = () => {
    const data = { format: 'apex30451-v2', exported: new Date().toISOString(), build: BUILD,
      lists: { scouting, matchNotes: notes }, docs: { picklist, checklist, batteries } };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = `Apex30451_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
  };
  const importFile = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.format !== 'apex30451-v2') throw new Error();
      const a = scoutApi.merge(d.lists?.scouting || []);
      const b = notesApi.merge(d.lists?.matchNotes || []);
      if (d.docs?.picklist && !picklist) setPicklist(d.docs.picklist);
      if (d.docs?.checklist && !checklist) setChecklist(d.docs.checklist);
      if (d.docs?.batteries && !batteries) setBatteries(d.docs.batteries);
      setMsg({ tone: 'good', text: `Loaded ${f.name}: ${a} new scouting reports, ${b} new match notes.` });
    } catch { setMsg({ tone: 'bad', text: `${f.name} is not an Apex backup file.` }); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/60 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Team share">
      <div className="bg-paper w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-2xl">Team share</h2>
          <button onClick={onClose} aria-label="Close" className="w-11 h-11 flex items-center justify-center rounded-lg bg-field"><X className="w-5 h-5" /></button>
        </div>
        {msg && <Note tone={msg.tone}>{msg.text}</Note>}

        {view === 'scan' && <QrScanner onResult={onScan} onClose={() => setView('main')} />}

        {view === 'send' && (
          <div className="space-y-2">
            <h3 className="font-semibold">Pick a report to show as a QR code</h3>
            {scouting.length === 0 && <p className="text-sm text-steel">No scouting reports on this device yet.</p>}
            {scouting.slice(0, 30).map((r) => (
              <button key={r.id} onClick={() => setView({ qr: { t: 'scout', d: r }, label: `Team ${r.team}, ${r.match}` })}
                className="w-full text-left min-h-11 px-3 rounded-lg bg-field border border-mist text-sm">
                Team <b>{r.team}</b> · {r.match} · {r.total} pts
              </button>
            ))}
            <Button variant="quiet" className="w-full" onClick={() => setView('main')}>Back</Button>
          </div>
        )}
        {view?.qr && (
          <div className="space-y-2 text-center">
            <QrImage text={JSON.stringify({ [TAG]: 1, ...view.qr })} />
            <p className="text-sm text-steel">{view.label}</p>
            <Button variant="quiet" className="w-full" onClick={() => setView('main')}>Done</Button>
          </div>
        )}

        {view === 'main' && (
          <>
            <section className="space-y-2">
              <h3 className="font-display font-bold text-lg">Team sync</h3>
              {!CLOUD_READY && (
                <Note tone="warn">Cloud sync is not switched on yet: each device keeps its own data. A mentor sets it up once (docs/SETUP_FIREBASE.md). QR codes and backup files work meanwhile.</Note>
              )}
              {CLOUD_READY && s.mode === 'cloud' && (
                <>
                  <p className="text-sm text-steel">This device is in the team space. Teammates join by scanning this code.</p>
                  <QrImage text={JSON.stringify({ [TAG]: 1, t: 'join', code: s.code })} size={200} />
                  <p className="text-center font-display font-bold tracking-wide">{s.code}</p>
                  <Note>Only share this code with the team. Anyone who has it can see and change our scouting data.</Note>
                  <Button variant="danger" className="w-full" onClick={() => { leaveSpace(); setMsg({ tone: 'info', text: 'Left team sync. This device now keeps its own data.' }); }}>Leave team sync on this device</Button>
                </>
              )}
              {CLOUD_READY && s.mode !== 'cloud' && (
                <>
                  <p className="text-sm text-steel">Scan the team code on a teammate's device, or type it.</p>
                  <Button className="w-full" onClick={() => setView('scan')}><Camera className="w-4 h-4" /> Scan team code</Button>
                  <div className="flex gap-2">
                    <input value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/^APEX/, 'apex'))} placeholder="apex-XXXX-XXXX-XXXX"
                      className="flex-1 min-h-11 px-3 rounded-lg border border-mist bg-field font-semibold" aria-label="Team code" />
                    <Button variant="quiet" onClick={() => join(typed)}>Join</Button>
                  </div>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-steel">First device on the team? Create the team space</summary>
                    <div className="pt-2"><Button variant="go" className="w-full" onClick={() => join(newSpaceCode())}>Create team space</Button></div>
                  </details>
                </>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="font-display font-bold text-lg">No signal? Use QR codes</h3>
              <p className="text-sm text-steel">Show one scouting report as a QR; the other device scans it.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="quiet" onClick={() => setView('send')}><QrCode className="w-4 h-4" /> Show a report</Button>
                <Button variant="quiet" onClick={() => setView('scan')}><Camera className="w-4 h-4" /> Scan</Button>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-display font-bold text-lg">Backup file</h3>
              <p className="text-sm text-steel">All scouting, pick list, checklist and batteries in one file. Loading a file adds what is missing; it never deletes.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="quiet" onClick={exportFile}><Download className="w-4 h-4" /> Save file</Button>
                <label className="inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-lg font-semibold text-sm bg-field border border-mist cursor-pointer">
                  <Upload className="w-4 h-4" /> Load file
                  <input type="file" accept=".json,application/json" onChange={importFile} className="hidden" />
                </label>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-display font-bold text-lg">Put the app on another device</h3>
              <QrImage text={appUrl} size={160} />
              <p className="text-xs text-center text-steel break-all">{appUrl}</p>
              <ul className="text-sm text-steel space-y-1">
                <li><b className="text-ink">iPad / iPhone:</b> open in Safari, tap Share, then Add to Home Screen.</li>
                <li><b className="text-ink">Android:</b> open in Chrome, tap the menu, then Add to Home screen.</li>
                <li>Open it once with signal. After that it also works with no signal.</li>
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

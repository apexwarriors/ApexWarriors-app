import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { X, Download, Upload, QrCode, Camera, CheckCircle2, AlertTriangle } from 'lucide-react';

// Moving data between devices without any radio link at the venue
// (game manual rule E301 bans team Wi-Fi, hotspots and Bluetooth):
//   - QR codes: one scout report or match per code, scanned with the camera.
//   - Team data file: everything at once, sent by AirDrop / USB / Drive when convenient.

const QR_TAG = 'a30451';

export function buildTeamFile(data) {
  return { format: 'apex30451-team-data', version: 2, exported: new Date().toISOString(), data };
}

function downloadJson(obj, name) {
  const blob = new Blob([JSON.stringify(obj)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function QrImage({ text, size = 260 }) {
  const [src, setSrc] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { errorCorrectionLevel: 'L', margin: 2, width: size })
      .then(setSrc)
      .catch(() => setErr('Too much data for one QR code. Use the team data file instead.'));
  }, [text, size]);
  if (err) return <p className="text-xs text-amber-500">{err}</p>;
  return src ? <img src={src} alt="QR code" width={size} height={size} className="mx-auto rounded-lg bg-white" /> : null;
}

function Scanner({ onResult, onClose, ui }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let stream, raf, stopped = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        const v = videoRef.current;
        v.srcObject = stream;
        await v.play();
        const tick = () => {
          if (stopped) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            const c = canvasRef.current;
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const img = ctx.getImageData(0, 0, c.width, c.height);
            const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            if (code && code.data) {
              stopped = true;
              onResult(code.data);
              return;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) {
        setErr('Camera not available. Allow camera access for this site, or use the team data file instead.');
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);
  return (
    <div className="space-y-2">
      {err ? (
        <p className="text-xs text-amber-500">{err}</p>
      ) : (
        <video ref={videoRef} playsInline muted className="w-full rounded-xl bg-black aspect-[4/3] object-cover" />
      )}
      <canvas ref={canvasRef} className="hidden" />
      <button onClick={onClose} className={`w-full py-2 rounded-xl border text-xs font-bold ${ui.sub}`}>Stop camera</button>
    </div>
  );
}

export default function TeamShare({ ui, onClose, data, onImport, logo }) {
  // data: { matches, scoutReports, batteries, checklist, fieldPlans, telemetry }
  const fileRef = useRef(null);
  const [view, setView] = useState('menu'); // menu | send | scan
  const [qrItem, setQrItem] = useState(null);
  const [msg, setMsg] = useState(null); // { ok, text }
  const appUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';

  const report = (ok, text) => setMsg({ ok, text });

  const handleScan = (text) => {
    setView('menu');
    try {
      const p = JSON.parse(text);
      if (p[QR_TAG] !== 1 || !p.t || !p.d) throw new Error();
      const res = onImport({ [p.t === 'scout' ? 'scoutReports' : 'matches']: [p.d] });
      report(true, `Received ${p.t === 'scout' ? 'scout report' : 'match'} ${p.d.teamNumber || p.d.id}. ${res}`);
    } catch {
      report(false, 'That QR code is not from the Apex app.');
    }
  };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.format !== 'apex30451-team-data' || !d.data) throw new Error();
      const res = await onImport(d.data);
      report(true, `Imported ${f.name}. ${res}`);
    } catch {
      report(false, `${f.name} is not an Apex team data file.`);
    }
  };

  const qrPayload = (t, d) => JSON.stringify({ [QR_TAG]: 1, t, d });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className={`border rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 shadow-xl space-y-4 ${ui.card}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {logo}
            <div>
              <h3 className="font-extrabold text-base">Team Share</h3>
              <p className={`text-xs ${ui.sec}`}>Move data between team devices — no Wi-Fi or Bluetooth needed</p>
            </div>
          </div>
          <button onClick={onClose} className={ui.muted} aria-label="Close"><X className="w-5 h-5" /></button>
        </div>

        {msg && (
          <div className={`p-3 rounded-xl text-xs font-bold flex gap-2 ${msg.ok ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
            {msg.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />} {msg.text}
          </div>
        )}

        {view === 'menu' && (
          <>
            <section className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase text-[#B92219]">At the event — QR codes</h4>
              <p className={`text-xs ${ui.sec}`}>Scouts show a code, the pit device scans it with its camera. One report per code.</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { setView('send'); setMsg(null); }}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#B92219] text-white text-xs font-bold">
                  <QrCode className="w-4 h-4" /> Show a QR
                </button>
                <button onClick={() => { setView('scan'); setMsg(null); }}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold ${ui.sub}`}>
                  <Camera className="w-4 h-4" /> Scan a QR
                </button>
              </div>
            </section>

            <section className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase text-[#B92219]">Everything at once — team data file</h4>
              <p className={`text-xs ${ui.sec}`}>
                Export makes one file with matches, scouting, pit, field plans and practice logs. Send it by AirDrop,
                Google Drive or USB, then Import on the other device. Imports add to what's there; nothing is deleted.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    const day = new Date().toISOString().slice(0, 10);
                    downloadJson(buildTeamFile(data), `Apex30451_TeamData_${day}.json`);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold ${ui.sub}`}>
                  <Download className="w-4 h-4" /> Export
                </button>
                <button onClick={() => fileRef.current?.click()}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold ${ui.sub}`}>
                  <Upload className="w-4 h-4" /> Import
                </button>
                <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} className="hidden" />
              </div>
            </section>

            <section className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase text-[#B92219]">Put the app on a new device</h4>
              <QrImage text={appUrl} size={170} />
              <p className={`text-[11px] break-all text-center ${ui.muted}`}>{appUrl}</p>
              <ul className={`text-[11px] space-y-1 ${ui.sec}`}>
                <li><strong>iPad / iPhone:</strong> open in Safari → Share → Add to Home Screen.</li>
                <li><strong>Android:</strong> open in Chrome → ⋮ menu → Add to Home screen / Install app.</li>
                <li><strong>Laptop:</strong> Chrome or Edge → install icon in the address bar.</li>
                <li>Open it once while online; after that it works with no signal. Each device keeps its own data.</li>
              </ul>
            </section>
          </>
        )}

        {view === 'send' && (
          <div className="space-y-3">
            {qrItem ? (
              <>
                <QrImage text={qrPayload(qrItem.t, qrItem.d)} />
                <p className={`text-xs text-center ${ui.sec}`}>{qrItem.label}</p>
                <button onClick={() => setQrItem(null)} className={`w-full py-2 rounded-xl border text-xs font-bold ${ui.sub}`}>Pick another</button>
              </>
            ) : (
              <>
                <h4 className="text-xs font-extrabold uppercase">Scout reports</h4>
                {data.scoutReports.length === 0 && <p className={`text-xs ${ui.muted}`}>None on this device yet.</p>}
                {[...data.scoutReports].reverse().map((r) => (
                  <button key={r.id} onClick={() => setQrItem({ t: 'scout', d: r, label: `Scout: ${r.teamNumber} ${r.teamName || ''} • ${r.matchNum || ''}` })}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs ${ui.sub}`}>
                    <strong>{r.teamNumber}</strong> {r.teamName} • {r.matchNum} • {r.totalPoints} pts
                  </button>
                ))}
                <h4 className="text-xs font-extrabold uppercase pt-2">Matches</h4>
                {data.matches.length === 0 && <p className={`text-xs ${ui.muted}`}>None on this device yet.</p>}
                {data.matches.map((m) => (
                  <button key={m.id} onClick={() => setQrItem({ t: 'match', d: m, label: `Match ${m.id} • ${m.alliance}` })}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs ${ui.sub}`}>
                    <strong>{m.id}</strong> {m.time} • {m.alliance} • {m.partner}
                  </button>
                ))}
              </>
            )}
            <button onClick={() => { setView('menu'); setQrItem(null); }} className={`w-full py-2 rounded-xl border text-xs font-bold ${ui.sub}`}>Back</button>
          </div>
        )}

        {view === 'scan' && <Scanner onResult={handleScan} onClose={() => setView('menu')} ui={ui} />}
      </div>
    </div>
  );
}

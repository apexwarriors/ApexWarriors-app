// Show a QR code, or scan one with the camera (no internet or Bluetooth needed).
import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';

export function QrImage({ text, size = 240 }) {
  const [src, setSrc] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { errorCorrectionLevel: 'L', margin: 2, width: size })
      .then(setSrc).catch(() => setErr('Too much data for one QR code. Use a backup file instead.'));
  }, [text, size]);
  if (err) return <p className="text-sm text-brand">{err}</p>;
  return src ? <img src={src} alt="QR code" width={size} height={size} className="mx-auto rounded-lg bg-white" /> : null;
}

export function QrScanner({ onResult, onClose }) {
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
            c.width = v.videoWidth; c.height = v.videoHeight;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const img = ctx.getImageData(0, 0, c.width, c.height);
            const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            if (code?.data) { stopped = true; onResult(code.data); return; }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setErr('Camera not available. Allow camera access for this app in the browser settings.');
      }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [onResult]);
  return (
    <div className="space-y-2">
      {err ? <p className="text-sm text-brand">{err}</p> : <video ref={videoRef} playsInline muted className="w-full rounded-lg bg-black aspect-[4/3] object-cover" />}
      <canvas ref={canvasRef} className="hidden" />
      <button onClick={onClose} className="w-full min-h-11 rounded-lg border border-mist bg-field font-semibold">Stop camera</button>
    </div>
  );
}

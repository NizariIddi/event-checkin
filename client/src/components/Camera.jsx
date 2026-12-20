import { Flashlight, FlashlightOff, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

export default function Camera({ onCode }) {
  const cb = useRef(onCode);
  cb.current = onCode;
  const [error, setError] = useState('');

  const [frame, setFrame] = useState(0);
  const [torch, setTorch] = useState(null);
  const [torchError, setTorchError] = useState(false);
  const reader = useRef(null);

  async function toggleTorch() {
    try {
      await reader.current.applyVideoConstraints({ advanced: [{ torch: !torch }] });
      setTorch(!torch);
    } catch {
      setTorch(null);
      setTorchError(true);
    }
  }

  useEffect(() => {
    const scanner = new Html5Qrcode('qr-reader', { verbose: false });
    reader.current = scanner;
    let handled = false;
    const started = scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => { const s = Math.floor(Math.min(w, h) * 0.75); setFrame(s); return { width: s, height: s }; } },
        (text) => { if (!handled) { handled = true; cb.current(text); } },
        () => {}
      )
      .then(() => {
        try {
          if (!handled && scanner.getRunningTrackCapabilities().torch) setTorch(false);
        } catch { /* Some browsers omit track capabilities. */ }
      })
      .catch(() => setError('Camera not available. Allow camera permission (HTTPS required), or use "Enter ID".'));

    return () => {
      handled = true;
      started.then(() => scanner.stop()).then(() => scanner.clear()).catch(() => {});
    };
  }, []);

  return (
    <div>
      <div className="relative grid min-h-[220px] items-center overflow-hidden rounded-2xl bg-ink">
        <div id="qr-reader" className="w-full" />
        {!error && frame > 0 && (
          <div aria-hidden="true" className="scan-frame" style={{ width: frame, height: frame }}>
            <div className="scan-beam" />
          </div>
        )}
        {torch !== null && (
          <button aria-pressed={torch} aria-label="Flashlight" onClick={toggleTorch}
            className="absolute bottom-3 right-3 grid size-12 place-items-center rounded-full bg-black/60 text-white">
            {torch ? <FlashlightOff /> : <Flashlight />}
          </button>
        )}
        {error && <div className="absolute inset-0 grid place-items-center text-white/60"><ScanLine size={72} /></div>}
      </div>
      {torchError && <p role="status" className="mt-2 text-sm text-steel">Flashlight unavailable on this camera.</p>}
      {error && <p className="mt-3 rounded-lg bg-warn-light p-3 text-sm text-ink">{error}</p>}
      {!error && <p className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-teal-dark"><ScanLine size={20} />Center the guest’s QR code inside the frame</p>}
    </div>
  );
}
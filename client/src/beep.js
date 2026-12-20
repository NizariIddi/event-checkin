import { useEffect, useRef } from 'react';

// Audio must be unlocked by a gesture on mobile. The visual result always works.
export function useScannerFeedback() {
  const audio = useRef(null);
  useEffect(() => {
    function unlock() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        audio.current ??= new Context();
        if (audio.current.state === 'suspended') audio.current.resume().catch(() => {});
      } catch { /* Device audio unavailable */ }
    }
    const events = ['pointerdown', 'keydown', 'click'];
    events.forEach(event => document.addEventListener(event, unlock));
    return () => {
      events.forEach(event => document.removeEventListener(event, unlock));
      audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, []);

  return status => {
    const admitted = status === 'checked_in';
    const valid = status === 'ok' || status === 'partial';
    const tones = admitted ? [660, 990] : valid ? [740] : [330, 220];
    try { navigator.vibrate?.(admitted ? [65, 45, 65] : valid ? 60 : [180, 60, 180]); } catch { /* Optional haptics */ }
    const ctx = audio.current;
    if (ctx?.state !== 'running') return;
    tones.forEach((frequency, i) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.15;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(t);
      oscillator.stop(t + 0.15);
    });
  };
}

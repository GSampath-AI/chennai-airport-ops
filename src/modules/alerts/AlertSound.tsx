import { useEffect, useRef } from 'react';
import { useAlertsStore } from '@/core/store';

/** Short original sine beep for new critical alerts. No external audio files. */
function beep(): void {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.18);
  osc.onended = () => {
    void ctx.close();
  };
}

export function AlertSound() {
  const alerts = useAlertsStore((s) => s.alerts);
  const enabled = useAlertsStore((s) => s.soundEnabled);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    const crit = alerts
      .filter((a) => a.severity === 'Critical' && !a.resolved && !a.acknowledged)
      .map((a) => a.id);
    if (seen.current === null) {
      seen.current = new Set(crit);
      return;
    }
    const fresh = crit.filter((id) => !seen.current?.has(id));
    seen.current = new Set(crit);
    if (fresh.length > 0 && enabled) beep();
  }, [alerts, enabled]);

  return null;
}

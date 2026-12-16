import { useEffect, useState } from 'react';

export function prefersReducedMotion(): boolean {
  if (typeof window.matchMedia !== 'function' || typeof window.requestAnimationFrame !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function skipCounting(): boolean {
  return prefersReducedMotion() || document.visibilityState === 'hidden';
}

export function useCountUp(target: number, duration = 700): number {
  const [value, setValue] = useState(() => (skipCounting() ? target : 0));
  useEffect(() => {
    if (skipCounting()) {
      setValue(target);
      return;
    }
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(progress === 1 ? target : Math.round((target * eased) / 1000) * 1000);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

export function pause(ms: number): Promise<void> {
  if (prefersReducedMotion()) {
    return Promise.resolve();
  }
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

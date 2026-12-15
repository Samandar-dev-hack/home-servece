import { useCallback, useEffect, useState } from 'react';

export function formatSeconds(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function secondsUntil(until: number): number {
  return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}

export function useCountdown() {
  const [until, setUntil] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    let shown = secondsUntil(until);
    if (shown === 0) {
      return;
    }
    const timer = setInterval(() => {
      const next = secondsUntil(until);
      if (next !== shown) {
        shown = next;
        setSecondsLeft(next);
      }
      if (next === 0) {
        clearInterval(timer);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [until]);

  const start = useCallback((seconds: number) => {
    const whole = Math.max(0, Math.ceil(seconds));
    setUntil(Date.now() + whole * 1000);
    setSecondsLeft(whole);
  }, []);

  return { secondsLeft, start };
}

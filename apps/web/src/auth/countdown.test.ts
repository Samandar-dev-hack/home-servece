import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatSeconds, useCountdown } from './countdown';

describe('useCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats seconds as m:ss', () => {
    expect(formatSeconds(60)).toBe('1:00');
    expect(formatSeconds(59)).toBe('0:59');
    expect(formatSeconds(5)).toBe('0:05');
  });

  it('counts down to zero and renders only when the whole seconds change', () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useCountdown();
    });
    const tick = (ms: number) => {
      for (let passed = 0; passed < ms; passed += 100) {
        act(() => {
          vi.advanceTimersByTime(100);
        });
      }
    };
    act(() => result.current.start(3));
    expect(result.current.secondsLeft).toBe(3);
    const before = renders;
    tick(1000);
    expect(result.current.secondsLeft).toBe(2);
    expect(renders - before).toBe(1);
    tick(2000);
    expect(result.current.secondsLeft).toBe(0);
    expect(renders - before).toBe(3);
    tick(5000);
    expect(renders - before).toBe(3);
  });
});

import { describe, expect, it } from 'vitest';
import { formatDate, formatTime } from './format';

const iso = '2026-12-16T09:05:00.000Z';

describe('order dates', () => {
  it('writes the date with the month in the chosen language', () => {
    expect(formatDate(iso, 'uz')).toMatch(/^16-dek, 2026, \d{2}:05$/);
    expect(formatDate(iso, 'ru')).toMatch(/^16 дек\. 2026 г\., \d{2}:05$/);
    expect(formatDate(iso, 'en')).toMatch(/Dec/);
  });

  it('writes the time on a 24-hour clock in every language', () => {
    expect(formatTime(iso, 'en')).toMatch(/^\d{2}:05$/);
    expect(formatTime(iso, 'uz')).toBe(formatTime(iso, 'en'));
  });

  it('writes nothing for a broken date', () => {
    expect(formatDate('nonsense', 'uz')).toBe('');
    expect(formatTime('nonsense', 'ru')).toBe('');
  });
});

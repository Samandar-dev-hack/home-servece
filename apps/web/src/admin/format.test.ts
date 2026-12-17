import { describe, expect, it } from 'vitest';
import { ru } from '../i18n/ru';
import { uz } from '../i18n/uz';
import { adminOrder } from '../testing';
import { waitingText } from './format';
import { isWaitingLong } from './hooks';

describe('long wait', () => {
  it('starts at fifteen whole minutes, like the server count', () => {
    const order = (waitingMinutes: number) => adminOrder({ status: 'NEW', waitingMinutes });
    expect(isWaitingLong(order(14))).toBe(false);
    expect(isWaitingLong(order(15))).toBe(true);
    expect(isWaitingLong(adminOrder({ status: 'ASSIGNED', waitingMinutes: null }))).toBe(false);
  });
});

describe('waiting time of an order nobody has taken', () => {
  it('counts minutes under an hour, hours under a day, then days', () => {
    expect(waitingText(23, uz)).toBe('Kutmoqda 23 daq');
    expect(waitingText(59, uz)).toBe('Kutmoqda 59 daq');
    expect(waitingText(60, uz)).toBe('Kutmoqda 1 soat');
    expect(waitingText(130, uz)).toBe('Kutmoqda 2 soat');
    expect(waitingText(1439, uz)).toBe('Kutmoqda 23 soat');
    expect(waitingText(1448, uz)).toBe('Kutmoqda 1 kun');
    expect(waitingText(4400, ru)).toBe('Ждёт 3 дн.');
  });
});

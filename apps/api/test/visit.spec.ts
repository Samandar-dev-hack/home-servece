import { HttpException } from '@nestjs/common';
import { parseOrder } from '../src/orders/order.dto';

const NOW = new Date('2026-12-17T10:30:00+05:00');

function body(extra: Record<string, unknown> = {}) {
  return {
    serviceKey: 'elektrSocket',
    urgent: false,
    timeSlot: 'SCHEDULED',
    visit: { date: '2026-12-17', startHour: 10 },
    clientKey: 'visit-key-1',
    address: { districtId: 1, street: 'Bunyodkor', house: '12' },
    ...extra,
  };
}

function codeOf(raw: unknown, now: Date = NOW): string | null {
  try {
    parseOrder(raw, now);
    return null;
  } catch (error) {
    if (!(error instanceof HttpException)) throw error;
    return (error.getResponse() as { code: string }).code;
  }
}

describe('order visit window', () => {
  it('turns a Tashkent day and a 2-hour window into a UTC start', () => {
    const today = parseOrder(body(), NOW);
    expect(today.timeSlot).toBe('SCHEDULED');
    expect(today.visitStart).toEqual(new Date('2026-12-17T05:00:00.000Z'));
    const last = parseOrder(body({ visit: { date: '2026-12-19', startHour: 22 } }), NOW);
    expect(last.visitStart).toEqual(new Date('2026-12-19T17:00:00.000Z'));
    const midnight = parseOrder(body({ visit: { date: '2026-12-18', startHour: 0 } }), NOW);
    expect(midnight.visitStart).toEqual(new Date('2026-12-17T19:00:00.000Z'));
  });

  it('allows the window that is still running and refuses one already over', () => {
    expect(codeOf(body({ visit: { date: '2026-12-17', startHour: 10 } }))).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-17', startHour: 8 } }))).toBe('TIME_INVALID');
    expect(codeOf(body({ visit: { date: '2026-12-17', startHour: 0 } }))).toBe('TIME_INVALID');
    const atTen = new Date('2026-12-17T10:00:00+05:00');
    expect(codeOf(body({ visit: { date: '2026-12-17', startHour: 8 } }), atTen)).toBe('TIME_INVALID');
    expect(codeOf(body({ visit: { date: '2026-12-17', startHour: 10 } }), atTen)).toBeNull();
    const lateEvening = new Date('2026-12-17T23:59:00+05:00');
    expect(codeOf(body({ visit: { date: '2026-12-17', startHour: 22 } }), lateEvening)).toBeNull();
  });

  it('accepts today and the next six days, nothing later or earlier', () => {
    expect(codeOf(body({ visit: { date: '2026-12-18', startHour: 6 } }))).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-19', startHour: 6 } }))).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-20', startHour: 6 } }))).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-23', startHour: 22 } }))).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-24', startHour: 0 } }))).toBe('TIME_INVALID');
    expect(codeOf(body({ visit: { date: '2026-12-16', startHour: 22 } }))).toBe('TIME_INVALID');
    expect(codeOf(body({ visit: { date: '2027-12-17', startHour: 10 } }))).toBe('TIME_INVALID');
  });

  it('counts days by the Tashkent calendar, not by UTC', () => {
    const afterMidnight = new Date('2026-12-17T01:00:00+05:00');
    expect(afterMidnight.toISOString().slice(0, 10)).toBe('2026-12-16');
    expect(codeOf(body({ visit: { date: '2026-12-16', startHour: 22 } }), afterMidnight)).toBe(
      'TIME_INVALID',
    );
    expect(codeOf(body({ visit: { date: '2026-12-17', startHour: 0 } }), afterMidnight)).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-19', startHour: 22 } }), afterMidnight)).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-23', startHour: 22 } }), afterMidnight)).toBeNull();
    expect(codeOf(body({ visit: { date: '2026-12-24', startHour: 0 } }), afterMidnight)).toBe('TIME_INVALID');
  });

  it('crosses month and year ends', () => {
    const newYearsEve = new Date('2026-12-31T12:00:00+05:00');
    expect(codeOf(body({ visit: { date: '2027-01-06', startHour: 12 } }), newYearsEve)).toBeNull();
    expect(codeOf(body({ visit: { date: '2027-01-07', startHour: 12 } }), newYearsEve)).toBe('TIME_INVALID');
  });

  it('refuses a start hour that is not an even hour from 0 to 22', () => {
    for (const startHour of [3, 23, -2, 24, 10.5, '10', null, undefined, true, [10], {}]) {
      expect({ startHour, code: codeOf(body({ visit: { date: '2026-12-18', startHour } })) }).toEqual({
        startHour,
        code: 'TIME_INVALID',
      });
    }
  });

  it('refuses a date that is not a real YYYY-MM-DD calendar day', () => {
    for (const date of [
      '2026-02-30',
      '2026-12-32',
      '2026-13-01',
      '2026-12-7',
      '26-12-18',
      '2026-12-18T00:00',
      '2026/12/18',
      ' 2026-12-18',
      '2026-12-18\u0000',
      '',
      20261218,
      null,
      undefined,
      ['2026-12-18'],
    ]) {
      expect({ date, code: codeOf(body({ visit: { date, startHour: 10 } })) }).toEqual({
        date,
        code: 'TIME_INVALID',
      });
    }
  });

  it('refuses SCHEDULED without a visit object', () => {
    for (const visit of [undefined, null, 'tomorrow', 5, ['2026-12-18', 10], true]) {
      expect({ visit, code: codeOf(body({ visit })) }).toEqual({ visit, code: 'TIME_INVALID' });
    }
  });

  it('ignores the visit for ASAP, the old day slots and urgent calls', () => {
    const broken = { date: 'nope', startHour: 3 };
    expect(parseOrder(body({ timeSlot: 'ASAP', visit: broken }), NOW)).toMatchObject({
      timeSlot: 'ASAP',
      visitStart: null,
    });
    for (const timeSlot of ['TODAY', 'TOMORROW']) {
      expect(parseOrder(body({ timeSlot, visit: undefined }), NOW)).toMatchObject({
        timeSlot,
        visitStart: null,
      });
    }
    expect(parseOrder(body({ urgent: true, visit: broken }), NOW)).toMatchObject({
      urgent: true,
      timeSlot: 'ASAP',
      visitStart: null,
    });
    expect(parseOrder(body({ urgent: true }), NOW)).toMatchObject({ timeSlot: 'ASAP', visitStart: null });
  });
});

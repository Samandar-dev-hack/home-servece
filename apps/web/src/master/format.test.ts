import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { ru } from '../i18n/ru';
import { uz } from '../i18n/uz';
import { digitsOnly, formatKm, yandexMapLink, yandexRouteLink } from './format';

describe('master format helpers', () => {
  it('writes the distance with a comma, and with a dot in English', () => {
    expect(uz.master.available.distance(formatKm(3.2, 'uz'))).toBe('~3,2 km');
    expect(ru.master.available.distance(formatKm(3.2, 'ru'))).toBe('~3,2 км');
    expect(en.master.available.distance(formatKm(3.2, 'en'))).toBe('~3.2 km');
  });

  it('keeps one decimal and drops a zero one', () => {
    expect(formatKm(0.04, 'uz')).toBe('0');
    expect(formatKm(12, 'kk')).toBe('12');
    expect(formatKm(7.25, 'tg')).toBe('7,3');
    expect(formatKm(1.96, 'en')).toBe('2');
  });

  it('builds the Yandex map and route links without a key', () => {
    expect(yandexMapLink(41.3385, 69.2853)).toBe('https://yandex.uz/maps/?pt=69.2853,41.3385&z=17&l=map');
    expect(yandexRouteLink(41.3385, 69.2853)).toBe('https://yandex.uz/maps/?rtext=~41.3385,69.2853&rtt=auto');
  });

  it('keeps only digits for the materials amount', () => {
    expect(digitsOnly('25 000 so‘m')).toBe('25000');
    expect(digitsOnly('007')).toBe('7');
    expect(digitsOnly('1234567890123')).toBe('123456789');
    expect(digitsOnly('')).toBe('');
  });
});

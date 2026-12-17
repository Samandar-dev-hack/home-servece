import { describe, expect, it } from 'vitest';
import authErrorsSource from '../../../api/src/auth/auth.errors.ts?raw';
import httpErrorsSource from '../../../api/src/common/http-errors.ts?raw';
import errorFilterSource from '../../../api/src/error.filter.ts?raw';
import masterErrorsSource from '../../../api/src/master/master.errors.ts?raw';
import orderErrorsSource from '../../../api/src/orders/order.errors.ts?raw';
import { en } from '../i18n/en';
import { ru } from '../i18n/ru';
import { uz } from '../i18n/uz';
import { ApiError } from './client';
import { errorCodes, errorText } from './errors';

function serverMessages(): Record<string, string> {
  const messages: Record<string, string> = {};
  const errorTable = /(\w+): \{\s*status: \d+,\s*message: ("[^"]*"|'[^']*'),?\s*\}/g;
  const constant = /\{ code: '(\w+)', message: ('[^']*'|"[^"]*") \}/g;
  for (const source of [
    authErrorsSource,
    httpErrorsSource,
    errorFilterSource,
    orderErrorsSource,
    masterErrorsSource,
  ]) {
    for (const pattern of [errorTable, constant]) {
      for (const match of source.matchAll(pattern)) {
        messages[match[1]] = match[2].slice(1, -1);
      }
    }
  }
  return messages;
}

describe('errorText', () => {
  it('uses the Uzbek texts of the server word for word', () => {
    const server = serverMessages();
    const serverCodes = errorCodes.filter((code) => code !== 'NETWORK');
    expect(Object.keys(server).sort()).toEqual([...serverCodes].sort());
    for (const code of serverCodes) {
      expect(uz.errors[code], code).toBe(server[code]);
    }
  });

  it('shows a known code in the current language', () => {
    const error = new ApiError(401, 'BAD_CREDENTIALS', "Telefon yoki parol noto'g'ri");
    expect(errorText(error, ru)).toBe(ru.errors.BAD_CREDENTIALS);
    expect(errorText(error, ru)).not.toBe("Telefon yoki parol noto'g'ri");
    expect(errorText(error, uz)).toBe("Telefon yoki parol noto'g'ri");
  });

  it('shows the network text in the current language', () => {
    expect(errorText(new ApiError(0, 'NETWORK', uz.errors.NETWORK), en)).toBe(en.errors.NETWORK);
  });

  it("shows the server's own text for a code the dictionary does not know", () => {
    expect(errorText(new ApiError(418, 'TEAPOT', 'Choynak band'), ru)).toBe('Choynak band');
  });

  it('shows the general text when the server sent neither a known code nor a text', () => {
    expect(errorText(new ApiError(502, 'UNKNOWN', ''), en)).toBe(en.errors.unknown);
  });

  it('does not treat a non-code key of the dictionary as a code', () => {
    expect(errorText(new ApiError(500, 'unknown', 'Server matni'), ru)).toBe('Server matni');
  });

  it('shows the general text for an error that is not from the API', () => {
    expect(errorText(new Error('boom'), ru)).toBe(ru.errors.unknown);
  });
});

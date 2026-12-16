import { describe, expect, it } from 'vitest';
import { dictionaries, type Dictionary } from './index';
import { languages } from './languages';
import { uz } from './uz';

type Leaf = [path: string, value: string];

function leaves(node: unknown, path = ''): Leaf[] {
  if (typeof node === 'string') {
    return [[path, node]];
  }
  if (typeof node === 'function') {
    return [[`${path}()`, String(node('Ali'))]];
  }
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    leaves(value, path ? `${path}.${key}` : key),
  );
}

describe('Dictionary', () => {
  it('accepts a dictionary with the same keys and different strings', () => {
    const other: Dictionary = {
      ...uz,
      common: { ...uz.common, retry: 'Retry' },
      customer: { ...uz.customer, greeting: (name: string) => `Hello, ${name}` },
    };
    expect(other.common.retry).toBe('Retry');
    expect(other.customer.greeting('Ali')).toBe('Hello, Ali');
  });

  it('has a dictionary for each of the six languages, uz first', () => {
    expect(languages.map((language) => language.code)).toEqual(['uz', 'kk', 'ky', 'tg', 'ru', 'en']);
    expect(Object.keys(dictionaries).sort()).toEqual(['en', 'kk', 'ky', 'ru', 'tg', 'uz']);
  });

  it.each(languages.map((language) => language.code))('%s has the same keys as uz', (code) => {
    const paths = (dictionary: Dictionary) => leaves(dictionary).map(([path]) => path);
    expect(paths(dictionaries[code])).toEqual(paths(uz));
  });

  it.each(languages.map((language) => language.code))('%s has no empty text', (code) => {
    for (const [path, value] of leaves(dictionaries[code])) {
      expect(value.trim(), path).not.toBe('');
    }
  });

  it.each(languages.map((language) => language.code))('%s keeps the name in the greeting', (code) => {
    expect(dictionaries[code].customer.greeting('Ali Valiyev')).toContain('Ali Valiyev');
  });

  it.each(languages.map((language) => language.code))(
    '%s keeps the email in the code line and the time on the resend button',
    (code) => {
      expect(dictionaries[code].code.sentTo('ali@misol.uz')).toContain('ali@misol.uz');
      expect(dictionaries[code].code.resendIn('0:59')).toContain('0:59');
      expect(dictionaries[code].code.sendIn('0:42')).toContain('0:42');
    },
  );

  it.each(languages.map((language) => language.code))('%s never mentions SMS', (code) => {
    for (const [path, value] of leaves(dictionaries[code])) {
      expect(value, path).not.toMatch(/sms/i);
    }
  });

  it('uses the Uzbek texts from the email sign-in plan', () => {
    expect(uz.common.email).toBe('Email');
    expect(uz.register.phoneHint).toBe("Usta siz bilan shu raqam orqali bog'lanadi");
    expect(uz.code.sentTo('ali@misol.uz')).toBe('ali@misol.uz manziliga kod yuborildi');
    expect(uz.code.label).toBe('Email kod');
    expect(uz.code.changeEmail).toBe("Emailni o'zgartirish");
    expect(uz.code.send).toBe('Kod yuborish');
  });

  it.each(languages.map((language) => language.code))(
    '%s shows the same password hint on the reset page as on registration',
    (code) => {
      expect(dictionaries[code].reset.passwordHint).toBe(dictionaries[code].register.passwordHint);
    },
  );

  it.each(languages.map((language) => language.code))(
    '%s keeps the app name and the phone sample untranslated and shows an email sample',
    (code) => {
      expect(dictionaries[code].common.appName).toBe('Home Service');
      expect(dictionaries[code].common.phonePlaceholder).toBe(uz.common.phonePlaceholder);
      expect(dictionaries[code].common.emailPlaceholder).toMatch(/^\S+@gmail\.com$/);
      expect(dictionaries[code].errors.EMAIL_INVALID).toContain(dictionaries[code].common.emailPlaceholder);
    },
  );
});

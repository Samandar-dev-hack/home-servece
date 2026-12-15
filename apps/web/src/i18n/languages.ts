export const languages = [
  { code: 'uz', name: "O'zbekcha", short: "O'z" },
  { code: 'kk', name: 'Қазақша', short: 'Қаз' },
  { code: 'ky', name: 'Кыргызча', short: 'Кыр' },
  { code: 'tg', name: 'Тоҷикӣ', short: 'Тоҷ' },
  { code: 'ru', name: 'Русский', short: 'Рус' },
  { code: 'en', name: 'English', short: 'Eng' },
] as const;

export type Language = (typeof languages)[number];

export type LanguageCode = Language['code'];

export const defaultLanguage: LanguageCode = 'uz';

export function isLanguageCode(value: unknown): value is LanguageCode {
  return languages.some((language) => language.code === value);
}

export function languageByCode(code: LanguageCode): Language {
  return languages.find((language) => language.code === code)!;
}

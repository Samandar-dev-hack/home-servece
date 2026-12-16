import type { LanguageCode } from './languages';
import { uz } from './uz';

export type Dictionary = typeof uz;

const loaders: Record<Exclude<LanguageCode, 'uz'>, () => Promise<Dictionary>> = {
  kk: () => import('./kk').then((module) => module.kk),
  ky: () => import('./ky').then((module) => module.ky),
  tg: () => import('./tg').then((module) => module.tg),
  ru: () => import('./ru').then((module) => module.ru),
  en: () => import('./en').then((module) => module.en),
};

const loaded = new Map<LanguageCode, Dictionary>([['uz', uz]]);

export function loadedDictionary(code: LanguageCode): Dictionary | undefined {
  return loaded.get(code);
}

export async function loadDictionary(code: LanguageCode): Promise<Dictionary> {
  const ready = loaded.get(code);
  if (ready) {
    return ready;
  }
  const dictionary = await loaders[code as Exclude<LanguageCode, 'uz'>]();
  loaded.set(code, dictionary);
  return dictionary;
}

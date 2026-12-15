import { en } from './en';
import { kk } from './kk';
import { ky } from './ky';
import type { LanguageCode } from './languages';
import { ru } from './ru';
import { tg } from './tg';
import { uz } from './uz';

export type Dictionary = typeof uz;

export const dictionaries: Record<LanguageCode, Dictionary> = { uz, kk, ky, tg, ru, en };

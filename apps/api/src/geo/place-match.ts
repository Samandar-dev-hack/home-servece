import { GeoAddress } from './geocoder';

const DISTRICT_FIELDS = ['district', 'city_district', 'suburb', 'county'] as const;
const STREET_FIELDS = ['road', 'locality', 'quarter', 'neighbourhood'] as const;
const STREET_MAX = 120;
const STEM_MIN = 4;
const DROPPED_WORDS = new Set(['tumani', 'tuman', 'район', 'туман', 'тумани']);
const UZBEK_CYRILLIC: Record<string, string> = { ғ: 'г', қ: 'к', ҳ: 'х', ў: 'у' };

const ALIASES: Record<string, string[]> = {
  bektemir: ['bektemir', 'бектемир'],
  chilonzor: ['chilonzor', 'chilanzar', 'чиланзар', 'чилонзор'],
  mirobod: ['mirobod', 'mirabad', 'мирабад', 'миробод'],
  'mirzo-ulugbek': ['mirzo ulugbek', 'mirzoulugbek', 'mirzo-ulugbek', 'мирзо улугбек', 'мирзо-улугбек'],
  olmazor: ['olmazor', 'almazar', 'алмазар', 'олмазор'],
  sergeli: ['sergeli', 'sirgali', 'сергели'],
  shayxontohur: ['shayxontohur', 'shayhontohur', 'shaykhantakhur', 'шайхантахур', 'шайхонтохур'],
  uchtepa: ['uchtepa', 'учтепа'],
  yakkasaroy: ['yakkasaroy', 'yakkasaray', 'яккасарай', 'яккасарой'],
  yangihayot: ['yangihayot', 'янгихаёт', 'янгиҳаёт'],
  yashnobod: ['yashnobod', 'yashnabad', 'яшнабад', 'яшнобод'],
  yunusobod: ['yunusobod', 'yunusabad', 'юнусабад', 'юнусобод'],
};

export function normalizePlaceName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[ʻʼ’‘`']/g, '')
    .replace(/[ғқҳў]/g, (letter) => UZBEK_CYRILLIC[letter])
    .split(/[\s\-‐–—]+/)
    .filter((word) => word !== '' && !DROPPED_WORDS.has(word))
    .join('');
}

function stemOf(alias: string): string {
  const stem = alias.replace(/[aeiouаеёиоуыэюя]+$/, '');
  return stem.length >= STEM_MIN ? stem : alias;
}

const STEMS: Array<[string, string]> = Object.entries(ALIASES)
  .flatMap(([slug, aliases]) => aliases.map((alias): [string, string] => [slug, stemOf(normalizePlaceName(alias))]))
  .sort((a, b) => b[1].length - a[1].length);

function matchName(value: string): string | null {
  const name = normalizePlaceName(value);
  if (name === '') return null;
  const found = STEMS.find(([, stem]) => name.startsWith(stem));
  return found ? found[0] : null;
}

export function matchDistrict(address: GeoAddress): string | null {
  for (const field of DISTRICT_FIELDS) {
    const value = address[field];
    const slug = typeof value === 'string' ? matchName(value) : null;
    if (slug) return slug;
  }
  return null;
}

export function pickStreet(address: GeoAddress): string | null {
  for (const field of STREET_FIELDS) {
    const value = address[field];
    const street = typeof value === 'string' ? value.trim() : '';
    if (street !== '') return street.slice(0, STREET_MAX).trim();
  }
  return null;
}

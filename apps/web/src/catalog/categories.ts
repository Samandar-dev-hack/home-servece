import type { Dictionary } from '../i18n';

export type CategorySlug = 'elektr' | 'santexnika';

type Strings = Dictionary['categories'];

export type Category = {
  slug: CategorySlug;
  titleKey: keyof Strings['titles'];
  subtitleKey: keyof Strings['subtitles'];
  services: ServiceKey[];
};

export const categories: Category[] = [
  {
    slug: 'elektr',
    titleKey: 'elektr',
    subtitleKey: 'elektr',
    services: [
      'elektrSocket',
      'elektrLamp',
      'elektrBreaker',
      'elektrWiring',
      'elektrLine',
      'elektrOther',
    ],
  },
  {
    slug: 'santexnika',
    titleKey: 'santexnika',
    subtitleKey: 'santexnika',
    services: [
      'santexnikaTap',
      'santexnikaLeak',
      'santexnikaToilet',
      'santexnikaHeater',
      'santexnikaClog',
      'santexnikaOther',
    ],
  },
];

export type ServiceKey = keyof Strings['services'];

export function isCategorySlug(value: unknown): value is CategorySlug {
  return value === 'elektr' || value === 'santexnika';
}

export function formatAmount(amount: number): string {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

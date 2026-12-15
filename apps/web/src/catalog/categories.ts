import type { Dictionary } from '../i18n';

export type CategorySlug = 'elektr' | 'santexnika';

type Strings = Dictionary['categories'];

export type Category = {
  slug: CategorySlug;
  titleKey: keyof Strings['titles'];
  subtitleKey: keyof Strings['subtitles'];
  services: (keyof Strings['services'])[];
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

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

export type ServicePrice =
  | { kind: 'fixed'; amount: number }
  | { kind: 'from'; amount: number }
  | { kind: 'onSite' };

export const servicePrices: Record<ServiceKey, ServicePrice> = {
  elektrSocket: { kind: 'fixed', amount: 60000 },
  elektrLamp: { kind: 'fixed', amount: 100000 },
  elektrBreaker: { kind: 'fixed', amount: 80000 },
  elektrWiring: { kind: 'fixed', amount: 100000 },
  elektrLine: { kind: 'from', amount: 150000 },
  elektrOther: { kind: 'onSite' },
  santexnikaTap: { kind: 'fixed', amount: 100000 },
  santexnikaLeak: { kind: 'from', amount: 120000 },
  santexnikaToilet: { kind: 'from', amount: 150000 },
  santexnikaHeater: { kind: 'from', amount: 250000 },
  santexnikaClog: { kind: 'fixed', amount: 100000 },
  santexnikaOther: { kind: 'onSite' },
};

export function formatAmount(amount: number): string {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

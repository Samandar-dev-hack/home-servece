import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useT } from '../i18n/LanguageProvider';

type Tab = {
  to: string;
  key: 'home' | 'orders' | 'profile';
  icon: ReactNode;
};

const iconProps = {
  viewBox: '0 0 24 24',
  width: 24,
  height: 24,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const tabs: Tab[] = [
  {
    to: '/mijoz',
    key: 'home',
    icon: (
      <svg {...iconProps}>
        <path d="M4 11 12 4l8 7" />
        <path d="M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9" />
      </svg>
    ),
  },
  {
    to: '/mijoz/buyurtmalar',
    key: 'orders',
    icon: (
      <svg {...iconProps}>
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <path d="M9 9h6M9 13h6M9 17h3" />
      </svg>
    ),
  },
  {
    to: '/mijoz/profil',
    key: 'profile',
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5" />
      </svg>
    ),
  },
];

function activeTab(pathname: string): Tab['key'] {
  if (pathname.startsWith('/mijoz/buyurtmalar')) {
    return 'orders';
  }
  if (pathname.startsWith('/mijoz/profil')) {
    return 'profile';
  }
  return 'home';
}

export function TabBar() {
  const t = useT();
  const { pathname } = useLocation();
  const current = activeTab(pathname);
  return (
    <nav
      aria-label={t.nav.label}
      className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(12px,env(safe-area-inset-bottom))] font-sans"
    >
      <ul className="glass m-0 mx-auto box-border flex max-w-[420px] list-none gap-1 rounded-[24px] p-1.5">
        {tabs.map((tab) => {
          const active = tab.key === current;
          return (
            <li key={tab.key} className="flex-1">
              <Link
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[18px] text-xs font-semibold no-underline transition-colors duration-300 ${
                  active
                    ? 'bg-brand text-on-brand shadow-[0_10px_22px_-12px_rgb(26_86_255/0.9)]'
                    : 'text-muted'
                }`}
              >
                {tab.icon}
                {t.nav[tab.key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useT } from '../i18n/LanguageProvider';

type Tab = {
  to: string;
  key: 'home' | 'orders' | 'profile';
  icon: ReactNode;
};

type TabItem = { to: string; label: string; icon: ReactNode; active: boolean };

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

function masterTab(pathname: string): Tab['key'] {
  if (pathname.startsWith('/usta/buyurtmalar')) {
    return 'orders';
  }
  if (pathname.startsWith('/usta/profil')) {
    return 'profile';
  }
  return 'home';
}

function TabNav({ label, items }: { label: string; items: TabItem[] }) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(12px,env(safe-area-inset-bottom))] font-sans"
    >
      <ul className="glass m-0 mx-auto box-border flex max-w-[420px] list-none gap-1 rounded-[24px] p-1.5">
        {items.map((item) => (
          <li key={item.to} className="flex-1">
            <Link
              to={item.to}
              aria-current={item.active ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[18px] px-1 text-center text-xs leading-tight font-semibold no-underline transition-colors duration-300 ${
                item.active
                  ? 'bg-brand text-on-brand shadow-[0_10px_22px_-12px_color-mix(in_srgb,var(--color-brand)_90%,transparent)]'
                  : 'text-muted'
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function TabBar() {
  const t = useT();
  const { pathname } = useLocation();
  const current = activeTab(pathname);
  return (
    <TabNav
      label={t.nav.label}
      items={tabs.map((tab) => ({
        to: tab.to,
        label: t.nav[tab.key],
        icon: tab.icon,
        active: tab.key === current,
      }))}
    />
  );
}

const masterPaths: Record<Tab['key'], string> = {
  home: '/usta',
  orders: '/usta/buyurtmalar',
  profile: '/usta/profil',
};

export function MasterTabBar() {
  const t = useT();
  const { pathname } = useLocation();
  const current = masterTab(pathname);
  const labels: Record<Tab['key'], string> = {
    home: t.master.nav.available,
    orders: t.master.nav.orders,
    profile: t.master.nav.profile,
  };
  return (
    <TabNav
      label={t.master.nav.label}
      items={tabs.map((tab) => ({
        to: masterPaths[tab.key],
        label: labels[tab.key],
        icon: tab.icon,
        active: tab.key === current,
      }))}
    />
  );
}

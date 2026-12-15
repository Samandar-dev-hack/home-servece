import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../../index.html?raw';
import { appRoutes } from '../routes';

const fetchMock = vi.fn();

function renderLogin() {
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/kirish'] });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

function prefersDark(dark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: dark && query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

const user = userEvent.setup();

describe('day/night toggle', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify({ code: 'UNAUTHENTICATED', message: 'Avval tizimga kiring' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  it('switches to night and back, and saves the choice', async () => {
    prefersDark(false);
    renderLogin();
    const toggle = await screen.findByRole('button', { name: "Tungi ko'rinish" });
    expect(document.documentElement.dataset.theme).toBe('light');
    await user.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('hs.theme')).toBe('dark');
    expect(toggle).toHaveAccessibleName("Kunduzgi ko'rinish");
    await user.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('hs.theme')).toBe('light');
    expect(toggle).toHaveAccessibleName("Tungi ko'rinish");
  });

  it('follows the phone setting when nothing is saved', async () => {
    prefersDark(true);
    renderLogin();
    expect(await screen.findByRole('button', { name: "Kunduzgi ko'rinish" })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('hs.theme')).toBeNull();
  });

  it('prefers the saved choice over the phone setting', async () => {
    prefersDark(true);
    localStorage.setItem('hs.theme', 'light');
    renderLogin();
    expect(await screen.findByRole('button', { name: "Tungi ko'rinish" })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('opens in day mode when the browser cannot report the setting', async () => {
    renderLogin();
    expect(await screen.findByRole('button', { name: "Tungi ko'rinish" })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('names the toggle in the current language', async () => {
    localStorage.setItem('hs.lang', 'tg');
    localStorage.setItem('hs.theme', 'dark');
    renderLogin();
    expect(await screen.findByRole('button', { name: 'Намуди рӯзона' })).toBeInTheDocument();
  });
});

describe('theme script in index.html', () => {
  it.each([
    ['dark', false, 'dark'],
    ['light', true, 'light'],
    [null, true, 'dark'],
    [null, false, 'light'],
    ['purple', false, 'light'],
  ] as const)('saved %s, phone dark %s gives %s', (saved, dark, expected) => {
    const script = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1];
    expect(script).toBeTruthy();
    if (saved) {
      localStorage.setItem('hs.theme', saved);
    }
    prefersDark(dark);
    new Function(script!)();
    expect(document.documentElement.dataset.theme).toBe(expected);
  });
});

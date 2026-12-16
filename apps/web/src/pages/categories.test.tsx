import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '../auth/types';
import { appRoutes } from '../routes';

const fetchMock = vi.fn();

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockMe(me: SessionUser) {
  fetchMock.mockImplementation(async (url: string) =>
    url === '/api/auth/me'
      ? json(200, { user: me })
      : json(404, { code: 'NOT_FOUND', message: 'Topilmadi' }),
  );
}

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

const user = userEvent.setup();

const customer: SessionUser = {
  id: 1,
  phone: '+998901234567',
  fullName: 'Ali Valiyev',
  role: 'CUSTOMER',
  masterStatus: null,
};

const master: SessionUser = {
  id: 2,
  phone: '+998901112233',
  fullName: 'Usta',
  role: 'MASTER',
  masterStatus: 'APPROVED',
};

const plumbingServices = [
  "Kran almashtirish yoki ta'mirlash",
  'Quvur oqishi',
  'Unitaz va rakovina',
  "Suv isitgich o'rnatish yoki ta'mirlash",
  'Tiqilib qolgan quvur',
  'Boshqa muammo',
];

describe('customer categories', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('shows the Elektrik and Santexnik sections as links', async () => {
    mockMe(customer);
    renderAt('/mijoz');
    const electric = await screen.findByRole('link', { name: /Elektrik/ });
    const plumbing = screen.getByRole('link', { name: /Santexnik/ });
    expect(electric).toHaveAttribute('href', '/mijoz/xizmat/elektr');
    expect(electric).toHaveAccessibleName(/^Elektrik\s?Rozetka, chiroq, avtomat, sim$/);
    expect(plumbing).toHaveAttribute('href', '/mijoz/xizmat/santexnika');
    expect(plumbing).toHaveAccessibleName(/^Santexnik\s?Kran, quvur, unitaz, suv isitgich$/);
  });

  it('opens the plumbing page with its six services in order', async () => {
    mockMe(customer);
    renderAt('/mijoz');
    await user.click(await screen.findByRole('link', { name: /Santexnik/ }));
    expect(await screen.findByRole('heading', { name: 'Santexnik', level: 1 })).toBeInTheDocument();
    const buttons = within(screen.getByRole('list')).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(plumbingServices);
    expect(screen.getByRole('link', { name: 'Orqaga' })).toHaveAttribute('href', '/mijoz');
  });

  it('shows the coming-soon note in a status region after selecting a service', async () => {
    mockMe(customer);
    renderAt('/mijoz/xizmat/elektr');
    expect(await screen.findByRole('heading', { name: 'Elektrik', level: 1 })).toBeInTheDocument();
    expect(screen.queryByText('Buyurtma berish tez orada ishga tushadi')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Yangi liniya tortish/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Buyurtma berish tez orada ishga tushadi');
  });

  it('shows the labour price next to each electrical service', async () => {
    mockMe(customer);
    renderAt('/mijoz/xizmat/elektr');
    expect(await screen.findByRole('heading', { name: 'Elektrik', level: 1 })).toBeInTheDocument();
    const buttons = within(screen.getByRole('list')).getAllByRole('button');
    expect(buttons.map((b) => b.textContent?.replace(/ /g, ' '))).toEqual([
      "Rozetka yoki kalit almashtirish60 000 so'm",
      "Chiroq yoki qandil o'rnatish100 000 so'm",
      "Avtomatni tekshirish va almashtirish80 000 so'm",
      "Sim ta'miri, qisqa tutashuv100 000 so'm",
      "Yangi liniya tortish150 000 so'mdan",
      "Boshqa muammoUsta ko'rib aytadi",
    ]);
    expect(screen.getByText("Narx — ustaning ish haqi. Material alohida to'lanadi.")).toBeInTheDocument();
  });

  it('shows no prices and no price note for plumbing yet', async () => {
    mockMe(customer);
    renderAt('/mijoz/xizmat/santexnika');
    expect(await screen.findByRole('heading', { name: 'Santexnik', level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/so'm/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Material alohida/)).not.toBeInTheDocument();
  });

  it('shows the not-found page for an unknown category', async () => {
    mockMe(customer);
    renderAt('/mijoz/xizmat/yoq');
    expect(await screen.findByRole('heading', { name: 'Sahifa topilmadi' })).toBeInTheDocument();
  });

  it('sends a master who opens a category page to /usta', async () => {
    mockMe(master);
    const router = renderAt('/mijoz/xizmat/elektr');
    expect(await screen.findByText(/Siz tasdiqlangansiz/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/usta');
  });
});

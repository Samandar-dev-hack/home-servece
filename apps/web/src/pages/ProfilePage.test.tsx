import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, type Mock } from 'vitest';
import type { Address } from '../orders/types';
import { bodyOf, calls, json, mockApi, renderAt, stubFetch } from '../testing';

let fetchMock: Mock;

const user = userEvent.setup();

const home = { id: 4, districtId: 2, street: 'Bunyodkor 12', apartment: '5', landmark: null };

describe('profile page', () => {
  beforeEach(() => {
    fetchMock = stubFetch();
  });

  it('shows the name, the phone and one logout button', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [] } });
    renderAt('/mijoz/profil');
    expect(await screen.findByRole('heading', { name: 'Profil', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Ali Valiyev')).toBeInTheDocument();
    expect(screen.getByText('+998 90 123 45 67')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Chiqish' })).toHaveLength(1);
    expect(await screen.findByText("Hali saqlangan manzil yo'q")).toBeInTheDocument();
  });

  it('deletes a saved address', async () => {
    let addresses = [home];
    mockApi(fetchMock, {
      'GET /addresses': () => json(200, { addresses }),
      'DELETE /addresses/4': () => {
        addresses = [];
        return new Response(null, { status: 204 });
      },
    });
    renderAt('/mijoz/profil');
    const list = await screen.findByRole('list', { name: 'Saqlangan manzillar' });
    expect(await within(list).findByText('Chilonzor, Bunyodkor 12, 5-xonadon')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: "O'chirish: Chilonzor, Bunyodkor 12, 5-xonadon" }));
    expect(await screen.findByText("Hali saqlangan manzil yo'q")).toBeInTheDocument();
    expect(calls(fetchMock, 'DELETE', '/addresses/4')).toHaveLength(1);
  });

  it('adds a new address after checking it', async () => {
    let addresses: Address[] = [];
    mockApi(fetchMock, {
      'GET /addresses': () => json(200, { addresses }),
      'POST /addresses': (init: RequestInit | undefined) => {
        const body = bodyOf(init!) as { districtId: number; street: string };
        const address = { id: 5, apartment: null, landmark: null, ...body };
        addresses = [address];
        return json(201, { address });
      },
    });
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.click(screen.getByRole('button', { name: 'Manzilni saqlash' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tumanni tanlang');
    await user.selectOptions(screen.getByLabelText('Tuman'), 'Yunusobod');
    await user.type(screen.getByLabelText("Ko'cha va uy"), 'Amir Temur 7');
    await user.click(screen.getByRole('button', { name: 'Manzilni saqlash' }));
    expect(await screen.findByText('Manzil saqlandi')).toBeInTheDocument();
    expect(bodyOf(calls(fetchMock, 'POST', '/addresses')[0])).toEqual({ districtId: 12, street: 'Amir Temur 7' });
    const list = screen.getByRole('list', { name: 'Saqlangan manzillar' });
    expect(within(list).getByText('Yunusobod, Amir Temur 7')).toBeInTheDocument();
    expect(screen.getByLabelText("Ko'cha va uy")).toHaveValue('');
  });

  it('shows the limit instead of the form at ten addresses', async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({ ...home, id: index + 1, street: `Ko'cha ${index + 1}` }));
    mockApi(fetchMock, { 'GET /addresses': { addresses: many } });
    renderAt('/mijoz/profil');
    expect(await screen.findByText("Ko'pi bilan 10 ta manzil saqlash mumkin. Keraksizini o'chiring")).toBeInTheDocument();
    expect(screen.queryByLabelText("Ko'cha va uy")).not.toBeInTheDocument();
  });

  it('logs out to the login page', async () => {
    let loggedIn = true;
    mockApi(fetchMock, {
      'GET /addresses': { addresses: [] },
      'GET /auth/me': () =>
        loggedIn
          ? json(200, {
              user: { id: 1, phone: '+998901234567', fullName: 'Ali Valiyev', role: 'CUSTOMER', masterStatus: null },
            })
          : json(401, { code: 'UNAUTHENTICATED', message: 'Avval tizimga kiring' }),
      'POST /auth/logout': () => {
        loggedIn = false;
        return new Response(null, { status: 204 });
      },
    });
    const router = renderAt('/mijoz/profil');
    await user.click(await screen.findByRole('button', { name: 'Chiqish' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/kirish'));
  });
});

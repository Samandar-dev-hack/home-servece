import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, type Mock } from 'vitest';
import type { Address, NewAddress } from '../orders/types';
import {
  bodyOf,
  calls,
  json,
  mockApi,
  positionAt,
  positionFails,
  renderAt,
  stubFetch,
  stubGeolocation,
  unstubGeolocation,
} from '../testing';

let fetchMock: Mock;

const user = userEvent.setup();

const home: Address = {
  id: 4,
  districtId: 2,
  street: 'Bunyodkor 12',
  house: '',
  apartment: '5',
  landmark: null,
  latitude: null,
  longitude: null,
};

const REVERSE = 'GET /geo/reverse?lat=41.3385&lon=69.2853';

function savingAddresses() {
  let addresses: Address[] = [];
  return {
    'GET /addresses': () => json(200, { addresses }),
    'POST /addresses': (init: RequestInit | undefined) => {
      const body = bodyOf(init!) as NewAddress;
      const address: Address = {
        id: 5,
        apartment: null,
        landmark: null,
        latitude: null,
        longitude: null,
        ...body,
      };
      addresses = [address];
      return json(201, { address });
    },
  };
}

describe('profile page', () => {
  beforeEach(() => {
    fetchMock = stubFetch();
  });

  afterEach(() => {
    unstubGeolocation();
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
    mockApi(fetchMock, savingAddresses());
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    expect(screen.queryByRole('button', { name: 'Joylashuvimni aniqlash' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Manzilni saqlash' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tumanni tanlang');
    await user.selectOptions(screen.getByLabelText('Tuman'), 'Yunusobod');
    await user.type(screen.getByLabelText("Ko'cha yoki mahalla"), 'Amir Temur');
    await user.click(screen.getByRole('button', { name: 'Manzilni saqlash' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Uy raqamini yozing');
    expect(screen.getByLabelText('Uy raqami')).toHaveAttribute('aria-invalid', 'true');
    expect(calls(fetchMock, 'POST', '/addresses')).toHaveLength(0);
    await user.type(screen.getByLabelText('Uy raqami'), ' 7 ');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Xonadon (ixtiyoriy)'), '24');
    await user.type(screen.getByLabelText("Mo'ljal (ixtiyoriy)"), 'Bank yonida');
    await user.click(screen.getByRole('button', { name: 'Manzilni saqlash' }));
    expect(await screen.findByText('Manzil saqlandi')).toBeInTheDocument();
    expect(bodyOf(calls(fetchMock, 'POST', '/addresses')[0])).toEqual({
      districtId: 12,
      street: 'Amir Temur',
      house: '7',
      apartment: '24',
      landmark: 'Bank yonida',
    });
    const list = screen.getByRole('list', { name: 'Saqlangan manzillar' });
    expect(within(list).getByText('Yunusobod, Amir Temur, 7, 24-xonadon, Bank yonida')).toBeInTheDocument();
    expect(screen.getByLabelText("Ko'cha yoki mahalla")).toHaveValue('');
    expect(screen.getByLabelText('Uy raqami')).toHaveValue('');
  });

  it('credits Yandex when the address came from Yandex', async () => {
    const getCurrentPosition = stubGeolocation();
    getCurrentPosition.mockImplementation(positionAt(41.3385, 69.2853));
    mockApi(fetchMock, {
      ...savingAddresses(),
      [REVERSE]: { districtId: 12, street: 'улица Амира Темура', source: 'yandex' },
    });
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    await screen.findByText('Aniqlandi: Yunusobod, улица Амира Темура');
    expect(screen.getByText("Manzil ma'lumotlari: © Yandex")).toBeInTheDocument();
    expect(screen.queryByText(/OpenStreetMap/)).not.toBeInTheDocument();
  });

  it('fills the district and the street from the location and leaves the house to the user', async () => {
    const getCurrentPosition = stubGeolocation();
    getCurrentPosition.mockImplementation(positionAt(41.3385, 69.2853));
    mockApi(fetchMock, {
      ...savingAddresses(),
      [REVERSE]: { districtId: 12, street: "Amir Temur shoh ko'chasi" },
    });
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    expect(screen.queryByText(/OpenStreetMap|Yandex/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));

    const found = await screen.findByText("Aniqlandi: Yunusobod, Amir Temur shoh ko'chasi");
    expect(screen.getByText("Xarita ma'lumotlari: © OpenStreetMap")).toBeInTheDocument();
    expect(found.closest('[role="status"]')).not.toBeNull();
    expect(getCurrentPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
    });
    expect(screen.getByLabelText('Tuman')).toHaveValue('12');
    expect(screen.getByLabelText("Ko'cha yoki mahalla")).toHaveValue("Amir Temur shoh ko'chasi");
    const house = screen.getByLabelText('Uy raqami');
    expect(house).toHaveFocus();
    expect(house).toHaveAttribute('inputmode', 'text');

    await user.type(house, '7');
    await user.clear(screen.getByLabelText("Ko'cha yoki mahalla"));
    await user.type(screen.getByLabelText("Ko'cha yoki mahalla"), 'Amir Temur 1-tor');
    await user.click(screen.getByRole('button', { name: 'Manzilni saqlash' }));
    expect(await screen.findByText('Manzil saqlandi')).toBeInTheDocument();
    expect(bodyOf(calls(fetchMock, 'POST', '/addresses')[0])).toEqual({
      districtId: 12,
      street: 'Amir Temur 1-tor',
      house: '7',
      latitude: 41.3385,
      longitude: 69.2853,
    });
    expect(screen.queryByText(/^Aniqlandi/)).not.toBeInTheDocument();
  });

  it('replaces the place when the location is found again', async () => {
    const getCurrentPosition = stubGeolocation();
    getCurrentPosition.mockImplementationOnce(positionAt(41.3385, 69.2853));
    getCurrentPosition.mockImplementationOnce(positionAt(41.2856, 69.2034));
    mockApi(fetchMock, {
      ...savingAddresses(),
      [REVERSE]: { districtId: 12, street: "Amir Temur shoh ko'chasi" },
      'GET /geo/reverse?lat=41.2856&lon=69.2034': { districtId: 2, street: 'Bunyodkor shoh ko`chasi' },
    });
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    await screen.findByText(/^Aniqlandi: Yunusobod/);
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    expect(await screen.findByText('Aniqlandi: Chilonzor, Bunyodkor shoh ko`chasi')).toBeInTheDocument();
    expect(screen.getByLabelText('Tuman')).toHaveValue('2');
    await user.type(screen.getByLabelText('Uy raqami'), '3');
    await user.click(screen.getByRole('button', { name: 'Manzilni saqlash' }));
    await screen.findByText('Manzil saqlandi');
    expect(bodyOf(calls(fetchMock, 'POST', '/addresses')[0])).toMatchObject({
      districtId: 2,
      latitude: 41.2856,
      longitude: 69.2034,
    });
  });

  it('asks to pick the district when the location has none', async () => {
    stubGeolocation().mockImplementation(positionAt(41.3385, 69.2853));
    mockApi(fetchMock, { ...savingAddresses(), [REVERSE]: { districtId: null, street: 'Yangi mahalla' } });
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.selectOptions(screen.getByLabelText('Tuman'), 'Mirobod');
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    expect(await screen.findByText("Tumanni ro'yxatdan tanlang")).toBeInTheDocument();
    expect(screen.getByLabelText('Tuman')).toHaveValue('3');
    expect(screen.getByLabelText("Ko'cha yoki mahalla")).toHaveValue('Yangi mahalla');
  });

  it('keeps the typed street when the location has no street', async () => {
    stubGeolocation().mockImplementation(positionAt(41.3385, 69.2853));
    mockApi(fetchMock, { ...savingAddresses(), [REVERSE]: { districtId: 12, street: null } });
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.type(screen.getByLabelText("Ko'cha yoki mahalla"), 'Navoiy');
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    expect(await screen.findByText('Aniqlandi: Yunusobod')).toBeInTheDocument();
    expect(screen.getByLabelText("Ko'cha yoki mahalla")).toHaveValue('Navoiy');
  });

  it('shows a busy button while the location is being found', async () => {
    stubGeolocation().mockImplementation(() => undefined);
    mockApi(fetchMock, savingAddresses());
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    expect(screen.getByRole('button', { name: 'Aniqlanmoqda…' })).toHaveAttribute('aria-busy', 'true');
  });

  it.each([
    [1, "Joylashuvga ruxsat berilmadi. Manzilni qo'lda kiriting"],
    [2, "Joylashuvni aniqlab bo'lmadi. Qo'lda kiriting"],
    [3, "Joylashuvni aniqlab bo'lmadi. Qo'lda kiriting"],
  ])('says what went wrong when the browser gives error %i', async (code, text) => {
    stubGeolocation().mockImplementation(positionFails(code));
    mockApi(fetchMock, savingAddresses());
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(screen.getByLabelText('Tuman')).toHaveValue('');
    expect(fetchMock.mock.calls.some(([url]) => String(url).startsWith('/api/geo/'))).toBe(false);
  });

  it('shows the server text when the place cannot be found', async () => {
    stubGeolocation().mockImplementation(positionAt(41.3385, 69.2853));
    mockApi(fetchMock, {
      ...savingAddresses(),
      [REVERSE]: () =>
        json(502, { code: 'GEO_UNAVAILABLE', message: "Manzilni aniqlab bo'lmadi. Qo'lda kiriting" }),
    });
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Manzilni aniqlab bo'lmadi. Qo'lda kiriting");
    expect(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' })).not.toHaveAttribute('aria-busy');
  });

  it('hides the location button on a page that is not secure', async () => {
    stubGeolocation();
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false });
    mockApi(fetchMock, savingAddresses());
    renderAt('/mijoz/profil');
    await screen.findByText("Hali saqlangan manzil yo'q");
    expect(screen.queryByRole('button', { name: 'Joylashuvimni aniqlash' })).not.toBeInTheDocument();
    expect(screen.queryByText(/OpenStreetMap/)).not.toBeInTheDocument();
  });

  it('shows the limit instead of the form at ten addresses', async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      ...home,
      id: index + 1,
      street: `Ko'cha ${index + 1}`,
    }));
    mockApi(fetchMock, { 'GET /addresses': { addresses: many } });
    renderAt('/mijoz/profil');
    expect(
      await screen.findByText("Ko'pi bilan 10 ta manzil saqlash mumkin. Keraksizini o'chiring"),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Ko'cha yoki mahalla")).not.toBeInTheDocument();
  });

  it('logs out to the login page', async () => {
    let loggedIn = true;
    mockApi(fetchMock, {
      'GET /addresses': { addresses: [] },
      'GET /auth/me': () =>
        loggedIn
          ? json(200, {
              user: {
                id: 1,
                phone: '+998901234567',
                fullName: 'Ali Valiyev',
                role: 'CUSTOMER',
                masterStatus: null,
              },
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

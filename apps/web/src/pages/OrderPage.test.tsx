import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { Address } from '../orders/types';
import {
  bodyOf,
  calls,
  json,
  mockApi,
  orderDetail,
  positionAt,
  renderAt,
  stubFetch,
  stubGeolocation,
  unstubGeolocation,
} from '../testing';

let fetchMock: Mock;

const user = userEvent.setup({ applyAccept: false });

const savedAddress: Address = {
  id: 4,
  districtId: 2,
  street: 'Bunyodkor',
  house: '12',
  apartment: '5',
  landmark: null,
  latitude: null,
  longitude: null,
};

function png(name: string): File {
  return new File(['png'], name, { type: 'image/png' });
}

function photoInput(): HTMLInputElement {
  return screen.getByLabelText(/^Rasm qo'shish/) as HTMLInputElement;
}

async function goToPlace() {
  await user.click(screen.getByRole('button', { name: 'Davom etish' }));
  expect(await screen.findByRole('heading', { name: 'Manzil va vaqt', level: 2 })).toBeInTheDocument();
}

describe('order page', () => {
  beforeEach(() => {
    fetchMock = stubFetch();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn((file: File) => `blob:${file.name}`),
    });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: vi.fn() });
  });

  afterEach(() => {
    unstubGeolocation();
    Reflect.deleteProperty(URL, 'createObjectURL');
    Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  it('shows the chosen service as done and asks about the problem', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [] } });
    renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    expect(
      await screen.findByRole('heading', { name: 'Rozetka yoki kalit almashtirish', level: 1 }),
    ).toBeInTheDocument();
    const steps = within(screen.getByRole('list', { name: 'Buyurtma bosqichlari' })).getAllByRole('listitem');
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveTextContent('Xizmat');
    expect(steps[0]).toHaveTextContent('tayyor');
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('heading', { name: 'Muammoni yozing', level: 2 })).toBeInTheDocument();
    expect(screen.getByText("Hid yoki uchqun bo'lsa — avval avtomatni o'chiring")).toBeInTheDocument();
  });

  it('does not show the electric warning for a plumber', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [] } });
    renderAt('/mijoz/buyurtma?xizmat=santexnikaTap');
    expect(
      await screen.findByRole('heading', { name: "Kran almashtirish yoki ta'mirlash", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Hid yoki uchqun bo'lsa — avval avtomatni o'chiring")).not.toBeInTheDocument();
  });

  it('needs a description for a price set on site and then shows the inspection fee', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [] } });
    renderAt('/mijoz/buyurtma?xizmat=elektrOther');
    expect(await screen.findByRole('heading', { name: 'Boshqa muammo', level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/Usta kelib ko'radi/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Davom etish' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Muammoni kamida 10 ta belgi bilan yozing');
    expect(screen.getByRole('heading', { name: 'Muammoni yozing', level: 2 })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Muammo tavsifi'), "Oshxonada chiroq o'chyapti");
    expect(screen.getByText(/Usta kelib ko'radi/).textContent?.replace(/ /g, ' ')).toBe(
      "Usta kelib ko'radi — 50 000 so'm",
    );
    await user.click(screen.getByRole('switch', { name: /Shoshilinch \(\+30%\)/ }));
    expect(screen.getByText(/Usta kelib ko'radi/).textContent?.replace(/ /g, ' ')).toBe(
      "Usta kelib ko'radi — 65 000 so'm",
    );
    await goToPlace();
  });

  it('highlights only the time chip that is chosen', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [savedAddress] } });
    renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    await screen.findByLabelText('Muammo tavsifi');
    await goToPlace();
    const chip = (name: string) => screen.getByRole('radio', { name }).closest('label')!;
    await user.click(screen.getByRole('radio', { name: 'Ertaga' }));
    expect(chip('Ertaga')).toHaveClass('bg-brand');
    expect(chip('Tezroq')).not.toHaveClass('bg-brand');
    expect(chip('Bugun')).not.toHaveClass('bg-brand');
    await user.click(screen.getByRole('button', { name: 'Orqaga' }));
    await user.click(await screen.findByRole('switch', { name: /Shoshilinch/ }));
    await goToPlace();
    expect(screen.queryByRole('radio', { name: 'Ertaga' })).not.toBeInTheDocument();
    expect(chip('Tezroq')).toHaveClass('bg-brand');
    expect(screen.getByRole('radio', { name: 'Tezroq' })).toBeChecked();
  });

  it('keeps what was typed when going back a step', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [] } });
    renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    await user.type(await screen.findByLabelText('Muammo tavsifi'), 'Rozetka qizib ketyapti');
    await user.click(screen.getByRole('switch', { name: /Shoshilinch/ }));
    await goToPlace();
    await user.type(screen.getByLabelText("Ko'cha yoki mahalla"), 'Bunyodkor');
    await user.type(screen.getByLabelText('Uy raqami'), '12');
    await user.click(screen.getByRole('button', { name: 'Orqaga' }));
    expect(await screen.findByLabelText('Muammo tavsifi')).toHaveValue('Rozetka qizib ketyapti');
    expect(screen.getByRole('switch', { name: /Shoshilinch/ })).toBeChecked();
    await goToPlace();
    expect(screen.getByLabelText("Ko'cha yoki mahalla")).toHaveValue('Bunyodkor');
    expect(screen.getByLabelText('Uy raqami')).toHaveValue('12');
  });

  it('adds up to three photos with previews, checks type and size, and removes one', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [] } });
    renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    await screen.findByLabelText('Muammo tavsifi');
    await user.upload(photoInput(), [png('a.png'), png('b.png')]);
    expect(screen.getByRole('img', { name: '1-rasm' })).toHaveAttribute('src', 'blob:a.png');
    expect(screen.getByRole('img', { name: '2-rasm' })).toHaveAttribute('src', 'blob:b.png');

    await user.upload(photoInput(), new File(['gif'], 'c.gif', { type: 'image/gif' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Faqat JPG, PNG yoki WEBP rasm yuklang');

    const big = png('big.png');
    Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });
    await user.upload(photoInput(), big);
    expect(screen.getByRole('alert')).toHaveTextContent("Rasm 5 MB dan katta bo'lmasin");

    await user.upload(photoInput(), [png('d.png'), png('e.png')]);
    expect(screen.getAllByRole('img', { name: /-rasm$/ })).toHaveLength(3);
    expect(screen.getByRole('alert')).toHaveTextContent("Ko'pi bilan 3 ta rasm qo'shish mumkin");
    expect(photoInput()).toBeDisabled();

    await user.click(screen.getByRole('button', { name: "1-rasmni o'chirish" }));
    expect(screen.getAllByRole('img', { name: /-rasm$/ }).map((img) => img.getAttribute('src'))).toEqual([
      'blob:b.png',
      'blob:d.png',
    ]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:a.png');
  });

  it('orders to a saved address, uploads the photo and opens the status page', async () => {
    const order = orderDetail({ id: 9, photos: [{ id: 1 }] });
    mockApi(fetchMock, {
      'GET /addresses': { addresses: [savedAddress] },
      'POST /orders': () => json(201, { order }),
      'POST /orders/9/photos': () => json(201, { photo: { id: 1 } }),
      'GET /orders/9': { order },
    });
    const router = renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    await user.type(await screen.findByLabelText('Muammo tavsifi'), 'Rozetka uchqun chiqaryapti');
    const photo = png('rozetka.png');
    await user.upload(photoInput(), photo);
    await goToPlace();

    expect(await screen.findByRole('radio', { name: 'Chilonzor, Bunyodkor, 12, 5-xonadon' })).toBeChecked();
    expect(screen.queryByLabelText("Ko'cha yoki mahalla")).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Tezroq' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Bugun' }));
    const summary = screen.getByRole('region', { name: 'Narx' });
    expect(summary.textContent?.replace(/ /g, ' ')).toContain("Ish haqi60 000 so'm");
    expect(summary.textContent?.replace(/ /g, ' ')).toContain("Jami60 000 so'm");
    expect(summary).toHaveTextContent("Material alohida to'lanadi");

    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/mijoz/buyurtmalar/9'));

    const [post] = calls(fetchMock, 'POST', '/orders');
    const body = bodyOf(post) as Record<string, unknown>;
    expect(body).toEqual({
      serviceKey: 'elektrSocket',
      description: 'Rozetka uchqun chiqaryapti',
      urgent: false,
      timeSlot: 'TODAY',
      addressId: 4,
      clientKey: expect.any(String),
    });
    expect(String(body.clientKey).length).toBeGreaterThanOrEqual(8);
    const [upload] = calls(fetchMock, 'POST', '/orders/9/photos');
    expect(upload.headers).toEqual({ 'Content-Type': 'image/png' });
    expect(upload.body).toBe(photo);
    const urls = fetchMock.mock.calls.map(([url]) => url);
    expect(urls.indexOf('/api/orders')).toBeLessThan(urls.indexOf('/api/orders/9/photos'));
    expect(await screen.findByText('Buyurtma qabul qilindi!')).toBeInTheDocument();
  });

  it('orders an urgent call to a new address and saves it', async () => {
    const order = orderDetail({ id: 11, urgent: true, timeSlot: 'ASAP', surcharge: 18000, total: 78000 });
    mockApi(fetchMock, {
      'GET /addresses': { addresses: [] },
      'POST /orders': () => json(201, { order }),
      'GET /orders/11': { order },
    });
    const router = renderAt('/mijoz/buyurtma?xizmat=elektrSocket&shoshilinch=1');
    expect(await screen.findByRole('switch', { name: /Shoshilinch/ })).toBeChecked();
    await goToPlace();

    expect(screen.getByRole('radio', { name: 'Tezroq' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Bugun' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Ertaga' })).not.toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Narx' }).textContent?.replace(/ /g, ' ');
    expect(summary).toContain("Ish haqi60 000 so'm");
    expect(summary).toContain("Shoshilinch ustama (+30%)+18 000 so'm");
    expect(summary).toContain("Jami78 000 so'm");

    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tumanni tanlang');
    await user.selectOptions(screen.getByLabelText('Tuman'), 'Chilonzor');
    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    expect(screen.getByRole('alert')).toHaveTextContent("Manzilni to'liq yozing: ko'cha va uy");
    expect(calls(fetchMock, 'POST', '/orders')).toHaveLength(0);

    await user.type(screen.getByLabelText("Ko'cha yoki mahalla"), ' Bunyodkor ');
    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Uy raqamini yozing');
    expect(calls(fetchMock, 'POST', '/orders')).toHaveLength(0);
    await user.type(screen.getByLabelText('Uy raqami'), '12');
    await user.type(screen.getByLabelText("Mo'ljal (ixtiyoriy)"), 'Metro yonida');
    expect(screen.getByRole('checkbox', { name: 'Manzilni saqlash' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/mijoz/buyurtmalar/11'));
    expect(bodyOf(calls(fetchMock, 'POST', '/orders')[0])).toEqual({
      serviceKey: 'elektrSocket',
      description: '',
      urgent: true,
      timeSlot: 'ASAP',
      address: { districtId: 2, street: 'Bunyodkor', house: '12', landmark: 'Metro yonida', save: true },
      clientKey: expect.any(String),
    });
  });

  it('finds the place from the location and sends it with the order', async () => {
    const order = orderDetail({ id: 14, latitude: 41.3385, longitude: 69.2853 });
    stubGeolocation().mockImplementation(positionAt(41.3385, 69.2853));
    mockApi(fetchMock, {
      'GET /addresses': { addresses: [savedAddress] },
      'GET /geo/reverse?lat=41.3385&lon=69.2853': { districtId: 12, street: "Amir Temur shoh ko'chasi" },
      'POST /orders': () => json(201, { order }),
      'GET /orders/14': { order },
    });
    const router = renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    await screen.findByLabelText('Muammo tavsifi');
    await goToPlace();
    await user.click(await screen.findByRole('radio', { name: 'Yangi manzil' }));
    await user.click(screen.getByRole('button', { name: 'Joylashuvimni aniqlash' }));
    expect(await screen.findByText("Aniqlandi: Yunusobod, Amir Temur shoh ko'chasi")).toBeInTheDocument();
    expect(screen.getByLabelText('Uy raqami')).toHaveFocus();
    await user.type(screen.getByLabelText('Uy raqami'), '7A');
    await user.type(screen.getByLabelText('Xonadon (ixtiyoriy)'), '24');
    await user.click(screen.getByRole('checkbox', { name: 'Manzilni saqlash' }));
    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/mijoz/buyurtmalar/14'));
    expect((bodyOf(calls(fetchMock, 'POST', '/orders')[0]) as { address: unknown }).address).toEqual({
      districtId: 12,
      street: "Amir Temur shoh ko'chasi",
      house: '7A',
      apartment: '24',
      latitude: 41.3385,
      longitude: 69.2853,
      save: false,
    });
  });

  it('shows a lost connection and retries with the same key', async () => {
    const order = orderDetail({ id: 12 });
    let attempts = 0;
    mockApi(fetchMock, {
      'GET /addresses': { addresses: [savedAddress] },
      'POST /orders': () => {
        attempts += 1;
        if (attempts === 1) {
          throw new TypeError('Failed to fetch');
        }
        return json(201, { order });
      },
      'GET /orders/12': { order },
    });
    const router = renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    await screen.findByLabelText('Muammo tavsifi');
    await goToPlace();
    await screen.findByRole('radio', { name: /Bunyodkor/ });
    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Internet yo'q. Ulanib, qayta urinib ko'ring");
    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/mijoz/buyurtmalar/12'));
    const [first, second] = calls(fetchMock, 'POST', '/orders').map(
      (init) => bodyOf(init) as { clientKey: string },
    );
    expect(second.clientKey).toBe(first.clientKey);
  });

  it('sends one order even when the button is pressed twice', async () => {
    const order = orderDetail({ id: 13 });
    let release: () => void = () => undefined;
    mockApi(fetchMock, {
      'GET /addresses': { addresses: [savedAddress] },
      'POST /orders': () =>
        new Promise<Response>((resolve) => {
          release = () => resolve(json(201, { order }));
        }),
      'GET /orders/13': { order },
    });
    const router = renderAt('/mijoz/buyurtma?xizmat=elektrSocket');
    await screen.findByLabelText('Muammo tavsifi');
    await goToPlace();
    await screen.findByRole('radio', { name: /Bunyodkor/ });
    await user.click(screen.getByRole('button', { name: 'Buyurtma berish' }));
    const busy = await screen.findByRole('button', { name: 'Yuborilmoqda…' });
    expect(busy).toBeDisabled();
    await user.click(busy);
    expect(calls(fetchMock, 'POST', '/orders')).toHaveLength(1);
    release();
    await waitFor(() => expect(router.state.location.pathname).toBe('/mijoz/buyurtmalar/13'));
  });

  it('says so when the service is not in the catalog', async () => {
    mockApi(fetchMock, { 'GET /addresses': { addresses: [] } });
    renderAt('/mijoz/buyurtma?xizmat=yoq');
    expect(await screen.findByRole('alert')).toHaveTextContent("Xizmat topilmadi. Ro'yxatdan qayta tanlang");
  });
});

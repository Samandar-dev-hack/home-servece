import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, type Mock } from 'vitest';
import type { ServiceInput } from '../admin/hooks';
import { adminService, adminUser, bodyOf, calls, json, mockApi, renderAt, stubFetch } from '../testing';

let fetchMock: Mock;

const user = userEvent.setup();

const services = [
  adminService(),
  adminService({ key: 'elektrOther', priceKind: 'ON_SITE', amount: null, sortOrder: 6 }),
  adminService({ key: 'santexnikaTap', category: 'santexnika', amount: 100000, sortOrder: 7 }),
  adminService({
    key: 'santexnikaLeak',
    category: 'santexnika',
    priceKind: 'FROM',
    amount: 120000,
    active: false,
    sortOrder: 8,
  }),
];

function setup(patch?: (input: ServiceInput) => Response) {
  mockApi(
    fetchMock,
    {
      'GET /admin/services': { services },
      'PATCH /admin/services/elektrSocket': (init: RequestInit | undefined) => {
        const input = bodyOf(init!) as ServiceInput;
        return patch ? patch(input) : json(200, { service: adminService({ ...input }) });
      },
    },
    adminUser,
  );
  renderAt('/admin/xizmatlar');
}

async function socketRow() {
  const elektr = await screen.findByRole('region', { name: 'Elektrik' });
  return within(elektr).getByRole('form', { name: 'Rozetka yoki kalit almashtirish' });
}

describe('admin services and prices', () => {
  beforeEach(() => {
    fetchMock = stubFetch();
  });

  it('groups the services by section with their price and state', async () => {
    setup();
    expect(
      await screen.findByRole('heading', { name: 'Xizmatlar va narxlar', level: 1 }),
    ).toBeInTheDocument();
    const row = await socketRow();
    expect(within(row).getByLabelText('Narx turi')).toHaveValue('FIXED');
    expect(within(row).getByLabelText("Narx, so'm")).toHaveValue('60 000');
    expect(within(row).getByRole('switch', { name: 'Faol' })).toBeChecked();
    const other = within(screen.getByRole('region', { name: 'Elektrik' })).getByRole('form', {
      name: 'Boshqa muammo',
    });
    expect(within(other).getByLabelText('Narx turi')).toHaveValue('ON_SITE');
    expect(within(other).queryByLabelText("Narx, so'm")).not.toBeInTheDocument();
    const santexnika = screen.getByRole('region', { name: 'Santexnik' });
    const leak = within(santexnika).getByRole('form', { name: 'Quvur oqishi' });
    expect(within(leak).getByLabelText('Narx turi')).toHaveValue('FROM');
    expect(within(leak).getByRole('switch', { name: 'Faol' })).not.toBeChecked();
  });

  it('saves a new amount and says it was saved', async () => {
    setup();
    const row = await socketRow();
    const amount = within(row).getByLabelText("Narx, so'm");
    await user.clear(amount);
    await user.type(amount, '75000');
    expect(amount).toHaveValue('75 000');
    await user.click(within(row).getByRole('button', { name: 'Saqlash' }));
    expect(await within(row).findByText('Saqlandi')).toBeInTheDocument();
    expect(bodyOf(calls(fetchMock, 'PATCH', '/admin/services/elektrSocket')[0])).toEqual({
      priceKind: 'FIXED',
      amount: 75000,
      active: true,
    });
  });

  it('keeps the save button quiet until something on the row changes', async () => {
    setup();
    const row = await socketRow();
    const save = within(row).getByRole('button', { name: 'Saqlash' });
    expect(save).not.toHaveClass('bg-accent');
    await user.type(within(row).getByLabelText("Narx, so'm"), '0');
    expect(save).toHaveClass('bg-accent');
  });

  it('refuses an amount that is not a whole thousand', async () => {
    setup();
    const row = await socketRow();
    const amount = within(row).getByLabelText("Narx, so'm");
    await user.clear(amount);
    await user.type(amount, '75500');
    await user.click(within(row).getByRole('button', { name: 'Saqlash' }));
    expect(within(row).getByRole('alert')).toHaveTextContent("Narx noto'g'ri");
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(calls(fetchMock, 'PATCH', '/admin/services/elektrSocket')).toHaveLength(0);
  });

  it('refuses an empty amount and one above fifty million', async () => {
    setup();
    const row = await socketRow();
    const amount = within(row).getByLabelText("Narx, so'm");
    await user.clear(amount);
    await user.click(within(row).getByRole('button', { name: 'Saqlash' }));
    expect(within(row).getByRole('alert')).toHaveTextContent("Narx noto'g'ri");
    await user.type(amount, '51000000');
    await user.click(within(row).getByRole('button', { name: 'Saqlash' }));
    expect(within(row).getByRole('alert')).toHaveTextContent("Narx noto'g'ri");
    expect(calls(fetchMock, 'PATCH', '/admin/services/elektrSocket')).toHaveLength(0);
  });

  it('switches a service to an on-site price and turns it off', async () => {
    setup();
    const row = await socketRow();
    await user.selectOptions(within(row).getByLabelText('Narx turi'), 'Joyida');
    expect(within(row).queryByLabelText("Narx, so'm")).not.toBeInTheDocument();
    await user.click(within(row).getByRole('switch', { name: 'Faol' }));
    await user.click(within(row).getByRole('button', { name: 'Saqlash' }));
    await within(row).findByText('Saqlandi');
    expect(bodyOf(calls(fetchMock, 'PATCH', '/admin/services/elektrSocket')[0])).toEqual({
      priceKind: 'ON_SITE',
      amount: null,
      active: false,
    });
  });

  it('shows the server refusal on the row', async () => {
    setup(() => json(400, { code: 'PRICE_INVALID', message: "Narx noto'g'ri" }));
    const row = await socketRow();
    await user.click(within(row).getByRole('button', { name: 'Saqlash' }));
    expect(await within(row).findByRole('alert')).toHaveTextContent("Narx noto'g'ri");
    expect(within(row).queryByText('Saqlandi')).not.toBeInTheDocument();
  });
});

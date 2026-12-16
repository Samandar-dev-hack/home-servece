import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, type Mock } from 'vitest';
import type { AdminMaster } from '../admin/hooks';
import { adminMaster, adminUser, calls, json, mockApi, renderAt, stubFetch } from '../testing';

let fetchMock: Mock;

const user = userEvent.setup();

const PENDING = 'GET /admin/masters?status=PENDING';

describe('admin masters', () => {
  beforeEach(() => {
    fetchMock = stubFetch();
  });

  it('links to the masters from the admin home with the pending count', async () => {
    mockApi(fetchMock, { 'GET /admin/overview': { customers: 3, masters: 2, pendingMasters: 4 } }, adminUser);
    renderAt('/admin');
    const link = await screen.findByRole('link', { name: /Ustalar arizalari/ });
    expect(link).toHaveAttribute('href', '/admin/ustalar');
    await waitFor(() => expect(link).toHaveTextContent('4'));
  });

  it('shows the pending masters with their details and documents', async () => {
    mockApi(fetchMock, { [PENDING]: { masters: [adminMaster()] } }, adminUser);
    renderAt('/admin/ustalar');
    expect(await screen.findByRole('heading', { name: 'Ustalar', level: 1 })).toBeInTheDocument();
    const card = await screen.findByRole('article', { name: 'Jasur Karimov' });
    expect(within(card).getByRole('link', { name: '+998 90 111 22 33' })).toHaveAttribute(
      'href',
      'tel:+998901112233',
    );
    expect(within(card).getByText('Elektrik, Santexnik')).toBeInTheDocument();
    expect(await within(card).findByText('Chilonzor, Yunusobod')).toBeInTheDocument();
    expect(within(card).getByText('10 yillik tajriba')).toBeInTheDocument();
    expect(within(card).getByRole('img', { name: '1-hujjat' })).toHaveAttribute(
      'src',
      '/api/admin/masters/2/documents/5',
    );
    expect(within(card).getByRole('img', { name: '2-hujjat' })).toHaveAttribute(
      'src',
      '/api/admin/masters/2/documents/6',
    );
    expect(screen.getByRole('button', { name: 'Kutayotgan' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('approves a master and takes the card off the list', async () => {
    let masters: AdminMaster[] = [adminMaster(), adminMaster({ userId: 3, fullName: 'Bobur Aliyev' })];
    mockApi(
      fetchMock,
      {
        [PENDING]: () => json(200, { masters }),
        'POST /admin/masters/2/approve': () => {
          masters = masters.filter((item) => item.userId !== 2);
          return json(200, { master: adminMaster({ status: 'APPROVED' }) });
        },
      },
      adminUser,
    );
    renderAt('/admin/ustalar');
    const card = await screen.findByRole('article', { name: 'Jasur Karimov' });
    await user.click(within(card).getByRole('button', { name: 'Tasdiqlash' }));
    await waitFor(() =>
      expect(screen.queryByRole('article', { name: 'Jasur Karimov' })).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Jasur Karimov tasdiqlandi')).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Bobur Aliyev' })).toBeInTheDocument();
    expect(calls(fetchMock, 'POST', '/admin/masters/2/approve')).toHaveLength(1);
  });

  it('rejects a master', async () => {
    mockApi(
      fetchMock,
      {
        [PENDING]: { masters: [adminMaster()] },
        'POST /admin/masters/2/reject': () => json(200, { master: adminMaster({ status: 'REJECTED' }) }),
      },
      adminUser,
    );
    renderAt('/admin/ustalar');
    const card = await screen.findByRole('article', { name: 'Jasur Karimov' });
    await user.click(within(card).getByRole('button', { name: 'Rad etish' }));
    expect(await screen.findByText('Jasur Karimov rad etildi')).toBeInTheDocument();
    expect(calls(fetchMock, 'POST', '/admin/masters/2/reject')).toHaveLength(1);
  });

  it('switches the list with the status filter', async () => {
    mockApi(
      fetchMock,
      {
        [PENDING]: { masters: [] },
        'GET /admin/masters?status=APPROVED': {
          masters: [adminMaster({ status: 'APPROVED', fullName: 'Bobur Aliyev' })],
        },
      },
      adminUser,
    );
    renderAt('/admin/ustalar');
    expect(await screen.findByText("Bu ro'yxatda usta yo'q")).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tasdiqlangan' }));
    const card = await screen.findByRole('article', { name: 'Bobur Aliyev' });
    expect(within(card).queryByRole('button', { name: 'Tasdiqlash' })).not.toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Rad etish' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tasdiqlangan' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps a customer out of the admin masters page', async () => {
    mockApi(fetchMock, {});
    renderAt('/admin/ustalar');
    expect(await screen.findByText('Assalomu alaykum, Ali Valiyev')).toBeInTheDocument();
  });
});

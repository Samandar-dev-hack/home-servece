import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../AppProviders';
import Register from './Register';

const fetchMock = vi.fn();

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderPage(page: ReactElement) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AppProviders>
        <MemoryRouter>{page}</MemoryRouter>
      </AppProviders>
    </QueryClientProvider>,
  );
}

const user = userEvent.setup();

async function fillForm() {
  await user.type(screen.getByLabelText('Ism va familiya'), 'Ali Valiyev');
  await user.type(screen.getByLabelText('Telefon raqam'), '90 123 45 67');
  await user.type(screen.getByLabelText('Parol'), 'sirli-parol-1');
}

function createdUser(role: 'CUSTOMER' | 'MASTER') {
  return json(201, {
    user: {
      id: 1,
      phone: '+998901234567',
      fullName: 'Ali Valiyev',
      role,
      masterStatus: role === 'MASTER' ? 'PENDING' : null,
    },
  });
}

describe('Register', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('registers a customer by default', async () => {
    fetchMock.mockResolvedValueOnce(createdUser('CUSTOMER'));
    renderPage(<Register />);
    expect(screen.getByLabelText('Men mijozman')).toBeChecked();
    await fillForm();
    await user.click(screen.getByRole('button', { name: "Ro'yxatdan o'tish" }));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          phone: '90 123 45 67',
          password: 'sirli-parol-1',
          fullName: 'Ali Valiyev',
          role: 'CUSTOMER',
        }),
      }),
    );
  });

  it('sends role MASTER when "Men ustaman" is chosen', async () => {
    fetchMock.mockResolvedValueOnce(createdUser('MASTER'));
    renderPage(<Register />);
    await user.click(screen.getByLabelText('Men ustaman'));
    await fillForm();
    await user.click(screen.getByRole('button', { name: "Ro'yxatdan o'tish" }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.role).toBe('MASTER');
  });

  it('shows the server message when the phone is already registered', async () => {
    fetchMock.mockResolvedValueOnce(
      json(409, { code: 'PHONE_TAKEN', message: "Bu raqam ro'yxatdan o'tgan" }),
    );
    renderPage(<Register />);
    await fillForm();
    await user.click(screen.getByRole('button', { name: "Ro'yxatdan o'tish" }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Bu raqam ro'yxatdan o'tgan");
  });

  it('keeps the button disabled while the request is running', async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    renderPage(<Register />);
    await fillForm();
    await user.click(screen.getByRole('button', { name: "Ro'yxatdan o'tish" }));
    expect(screen.getByRole('button', { name: "Ro'yxatdan o'tish" })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the password hint', () => {
    renderPage(<Register />);
    expect(screen.getByText('Kamida 8 ta belgi')).toBeInTheDocument();
  });

  it('names the role group and keeps both radios inside it', () => {
    renderPage(<Register />);
    const group = screen.getByRole('group', { name: "Kim sifatida ro'yxatdan o'tasiz?" });
    expect(within(group).getAllByRole('radio')).toHaveLength(2);
    expect(within(group).getByLabelText('Men mijozman')).toBeInTheDocument();
    expect(within(group).getByLabelText('Men ustaman')).toBeInTheDocument();
  });
});

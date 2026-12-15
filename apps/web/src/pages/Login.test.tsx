import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../AppProviders';
import Login from './Login';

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

async function fillAndSubmit() {
  await user.type(screen.getByLabelText('Telefon raqam'), '90 123 45 67');
  await user.type(screen.getByLabelText('Parol'), 'xato-parol');
  await user.click(screen.getByRole('button', { name: 'Kirish' }));
}

describe('Login', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('sends the typed phone and password and shows the server message on failure', async () => {
    fetchMock.mockResolvedValueOnce(json(401, { message: "Telefon yoki parol noto'g'ri" }));
    renderPage(<Login />);
    await user.type(screen.getByLabelText('Telefon raqam'), '90 123 45 67');
    await user.type(screen.getByLabelText('Parol'), 'xato-parol');
    await user.click(screen.getByRole('button', { name: 'Kirish' }));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ phone: '90 123 45 67', password: 'xato-parol' }),
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent("Telefon yoki parol noto'g'ri");
  });

  it('keeps the button disabled while the request is running', async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    renderPage(<Login />);
    await fillAndSubmit();
    expect(screen.getByRole('button', { name: 'Kirish' })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('says the internet is down when the request cannot be sent', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderPage(<Login />);
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Internet yo'q. Ulanib, qayta urinib ko'ring",
    );
  });

  it('links to the registration page', () => {
    renderPage(<Login />);
    expect(screen.getByRole('link', { name: "Ro'yxatdan o'tish" })).toHaveAttribute(
      'href',
      '/royxatdan-otish',
    );
  });

  it('links to the password reset page', () => {
    renderPage(<Login />);
    expect(screen.getByRole('link', { name: 'Parolni unutdingizmi?' })).toHaveAttribute(
      'href',
      '/parol-tiklash',
    );
  });
});

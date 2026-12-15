import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../AppProviders';
import ResetPassword from './ResetPassword';

const fetchMock = vi.fn();

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderPage() {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <AppProviders>
        <MemoryRouter initialEntries={['/parol-tiklash']}>
          <Routes>
            <Route path="/parol-tiklash" element={<ResetPassword />} />
            <Route path="/mijoz" element={<p>Mijoz sahifasi</p>} />
            <Route path="/usta" element={<p>Usta sahifasi</p>} />
          </Routes>
        </MemoryRouter>
      </AppProviders>
    </QueryClientProvider>,
  );
  return { queryClient };
}

let user = userEvent.setup();

function codeSent(resendIn = 60) {
  return json(202, { expiresIn: 300, resendIn });
}

async function sendCode() {
  await user.type(screen.getByLabelText('Telefon raqam'), '+998 90 111 22 33');
  await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
  return screen.findByLabelText('SMS kod');
}

describe('ResetPassword', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    user = userEvent.setup();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends a code, saves the new password with it and lands the user on their home', async () => {
    fetchMock.mockResolvedValueOnce(codeSent()).mockResolvedValueOnce(
      json(200, {
        user: { id: 2, phone: '+998901112233', fullName: 'Usta', role: 'MASTER', masterStatus: 'APPROVED' },
      }),
    );
    const { queryClient } = renderPage();
    expect(screen.getByRole('heading', { name: 'Parolni tiklash' })).toBeInTheDocument();
    const codeField = await sendCode();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/auth/password/start',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ phone: '+998 90 111 22 33' }) }),
    );
    expect(screen.getByText('+998 90 111 22 33 raqamiga SMS yuborildi')).toBeInTheDocument();
    expect(codeField).toHaveAccessibleDescription(/^\+998\s90\s111\s22\s33 raqamiga SMS yuborildi$/);
    expect(codeField).toHaveFocus();
    expect(codeField).toHaveAttribute('autocomplete', 'one-time-code');
    const passwordField = screen.getByLabelText('Yangi parol');
    expect(passwordField).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByText('Kamida 8 ta belgi')).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Parolni saqlash' });
    await user.type(codeField, '12x34');
    expect(save).toBeDisabled();
    await user.type(codeField, '56');
    await user.type(passwordField, 'yangi-parol-1');
    expect(save).toBeEnabled();
    await user.click(save);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/password/reset',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ phone: '+998 90 111 22 33', code: '123456', password: 'yangi-parol-1' }),
      }),
    );
    expect(await screen.findByText('Usta sahifasi')).toBeInTheDocument();
    expect(queryClient.getQueryData(['me'])).toMatchObject({ role: 'MASTER' });
  });

  it('shows a first-step error and stays on the phone step', async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, { code: 'PHONE_INVALID', message: "Telefon raqam noto'g'ri. Namuna: +998 90 123 45 67" }),
    );
    renderPage();
    await user.type(screen.getByLabelText('Telefon raqam'), '12');
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Telefon raqam noto'g'ri");
    expect(screen.queryByLabelText('SMS kod')).not.toBeInTheDocument();
  });

  it('shows how long to wait on the phone step and stays there', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    fetchMock.mockResolvedValueOnce(
      json(429, { code: 'CODE_RESEND_WAIT', message: "Yangi kodni biroz keyin so'rang", retryIn: 42 }),
    );
    renderPage();
    await user.type(screen.getByLabelText('Telefon raqam'), '90 111 22 33');
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Yangi kodni biroz keyin so'rang");
    expect(screen.getByRole('button', { name: 'Kod yuborish — 0:42' })).toBeDisabled();
    expect(screen.queryByLabelText('SMS kod')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(42_000);
    });
    expect(screen.getByRole('button', { name: 'Kod yuborish' })).toBeEnabled();
  });

  it('keeps the send button disabled while the request is running', async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    renderPage();
    await user.type(screen.getByLabelText('Telefon raqam'), '90 111 22 33');
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(screen.getByRole('button', { name: 'Kod yuborish' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('goes back with "Raqamni o\'zgartirish" and keeps the phone', async () => {
    fetchMock.mockResolvedValueOnce(codeSent());
    renderPage();
    await sendCode();
    await user.click(screen.getByRole('button', { name: "Raqamni o'zgartirish" }));
    expect(screen.getByLabelText('Telefon raqam')).toHaveValue('+998 90 111 22 33');
    expect(screen.queryByLabelText('SMS kod')).not.toBeInTheDocument();
  });

  it('clears a dead code but keeps the new password', async () => {
    fetchMock
      .mockResolvedValueOnce(codeSent())
      .mockResolvedValueOnce(json(400, { code: 'CODE_EXPIRED', message: "Kod muddati tugadi. Yangi kod so'rang" }));
    renderPage();
    const codeField = await sendCode();
    await user.type(codeField, '123456');
    await user.type(screen.getByLabelText('Yangi parol'), 'yangi-parol-1');
    await user.click(screen.getByRole('button', { name: 'Parolni saqlash' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Kod muddati tugadi. Yangi kod so'rang");
    expect(codeField).toHaveValue('');
    expect(codeField).toHaveFocus();
    expect(screen.getByLabelText('Yangi parol')).toHaveValue('yangi-parol-1');
  });

  it('counts down, then asks for a new code for the same phone', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    fetchMock.mockResolvedValueOnce(codeSent()).mockResolvedValueOnce(codeSent());
    renderPage();
    const codeField = await sendCode();
    expect(screen.getByRole('button', { name: 'Qayta yuborish — 1:00' })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    await user.click(screen.getByRole('button', { name: 'Qayta yuborish' }));
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/password/start',
      expect.objectContaining({ body: JSON.stringify({ phone: '+998 90 111 22 33' }) }),
    );
    expect(await screen.findByRole('button', { name: 'Qayta yuborish — 1:00' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Yangi kod yuborildi');
    expect(codeField).toHaveFocus();
  });
});

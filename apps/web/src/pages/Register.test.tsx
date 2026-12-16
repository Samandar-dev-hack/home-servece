import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../AppProviders';
import type { Dictionary } from '../i18n';
import { ru } from '../i18n/ru';
import { uz } from '../i18n/uz';
import Register from './Register';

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
        <MemoryRouter initialEntries={['/royxatdan-otish']}>
          <Routes>
            <Route path="/royxatdan-otish" element={<Register />} />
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

async function fillForm(t: Dictionary = uz) {
  await user.type(screen.getByLabelText(t.register.fullName), 'Ali Valiyev');
  await user.type(screen.getByLabelText(t.common.email), 'ali@misol.uz');
  await user.type(screen.getByLabelText(t.common.phone), '90 123 45 67');
  await user.type(screen.getByLabelText(t.common.password), 'sirli-parol-1');
}

async function sendCode(t: Dictionary = uz) {
  await fillForm(t);
  await user.click(screen.getByRole('button', { name: t.code.send }));
  return screen.findByLabelText(t.code.label);
}

function codeSent(resendIn = 60) {
  return json(202, { expiresIn: 300, resendIn });
}

function createdUser(role: 'CUSTOMER' | 'MASTER') {
  return json(201, {
    user: {
      id: 1,
      email: 'ali@misol.uz',
      phone: '+998901234567',
      fullName: 'Ali Valiyev',
      role,
      masterStatus: role === 'MASTER' ? 'PENDING' : null,
    },
  });
}

const stepOneBody = {
  email: 'ali@misol.uz',
  phone: '90 123 45 67',
  password: 'sirli-parol-1',
  fullName: 'Ali Valiyev',
  role: 'CUSTOMER',
};

describe('Register', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    user = userEvent.setup();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends a code, then opens the account with it and lands a customer on the customer home', async () => {
    fetchMock.mockResolvedValueOnce(codeSent()).mockResolvedValueOnce(createdUser('CUSTOMER'));
    const { queryClient } = renderPage();
    expect(screen.getByLabelText('Men mijozman')).toBeChecked();
    const codeField = await sendCode();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/auth/register/start',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(stepOneBody) }),
    );
    expect(screen.getByRole('heading', { name: 'Kodni kiriting' })).toBeInTheDocument();
    expect(screen.getByText('ali@misol.uz manziliga kod yuborildi')).toBeInTheDocument();
    expect(codeField).toHaveAccessibleDescription('ali@misol.uz manziliga kod yuborildi');
    expect(document.body).not.toHaveTextContent(/sms/i);
    expect(codeField).toHaveFocus();
    expect(codeField).toHaveAttribute('inputmode', 'numeric');
    expect(codeField).toHaveAttribute('autocomplete', 'one-time-code');
    expect(codeField).toHaveAttribute('maxlength', '6');
    await user.type(codeField, '123456');
    await user.click(screen.getByRole('button', { name: 'Tasdiqlash' }));
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/register/verify',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'ali@misol.uz', code: '123456' }),
      }),
    );
    expect(await screen.findByText('Mijoz sahifasi')).toBeInTheDocument();
    expect(queryClient.getQueryData(['me'])).toMatchObject({ role: 'CUSTOMER', fullName: 'Ali Valiyev' });
  });

  it('sends role MASTER when "Men ustaman" is chosen and lands on the master home', async () => {
    fetchMock.mockResolvedValueOnce(codeSent()).mockResolvedValueOnce(createdUser('MASTER'));
    renderPage();
    await user.click(screen.getByLabelText('Men ustaman'));
    const codeField = await sendCode();
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.role).toBe('MASTER');
    await user.type(codeField, '654321');
    await user.click(screen.getByRole('button', { name: 'Tasdiqlash' }));
    expect(await screen.findByText('Usta sahifasi')).toBeInTheDocument();
  });

  it('shows the server error on the first step and stays there', async () => {
    fetchMock.mockResolvedValueOnce(
      json(409, { code: 'EMAIL_TAKEN', message: "Bu email ro'yxatdan o'tgan" }),
    );
    renderPage();
    await fillForm();
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Bu email ro'yxatdan o'tgan");
    expect(screen.queryByLabelText('Email kod')).not.toBeInTheDocument();
  });

  it('shows how long to wait on the first step when the server says it is too early', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    fetchMock.mockResolvedValueOnce(
      json(429, { code: 'CODE_RESEND_WAIT', message: "Yangi kodni biroz keyin so'rang", retryIn: 42 }),
    );
    renderPage();
    await fillForm();
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Yangi kodni biroz keyin so'rang");
    expect(screen.getByRole('button', { name: 'Kod yuborish — 0:42' })).toBeDisabled();
    expect(screen.queryByLabelText('Email kod')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(42_000);
    });
    expect(screen.getByRole('button', { name: 'Kod yuborish' })).toBeEnabled();
  });

  it('goes straight back to the code step when the same details are sent again during the countdown', async () => {
    fetchMock.mockResolvedValueOnce(codeSent());
    renderPage();
    await sendCode();
    await user.click(screen.getByRole('button', { name: "Emailni o'zgartirish" }));
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(await screen.findByLabelText('Email kod')).toHaveFocus();
    expect(screen.getByRole('button', { name: /^Qayta yuborish — / })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('asks the server again when the details were changed during the countdown', async () => {
    fetchMock
      .mockResolvedValueOnce(codeSent())
      .mockResolvedValueOnce(
        json(429, { code: 'CODE_RESEND_WAIT', message: "Yangi kodni biroz keyin so'rang", retryIn: 50 }),
      );
    renderPage();
    await sendCode();
    await user.click(screen.getByRole('button', { name: "Emailni o'zgartirish" }));
    await user.type(screen.getByLabelText('Parol'), '-yangi');
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).password).toBe('sirli-parol-1-yangi');
    expect(await screen.findByRole('button', { name: 'Kod yuborish — 0:50' })).toBeDisabled();
  });

  it('keeps the send button disabled while the request is running', async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    renderPage();
    await fillForm();
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(screen.getByRole('button', { name: 'Kod yuborish' })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the confirm and resend buttons disabled while the code is being checked', async () => {
    fetchMock.mockResolvedValueOnce(codeSent(0)).mockReturnValueOnce(new Promise(() => {}));
    renderPage();
    const codeField = await sendCode();
    expect(screen.getByRole('button', { name: 'Qayta yuborish' })).toBeEnabled();
    await user.type(codeField, '123456');
    await user.click(screen.getByRole('button', { name: 'Tasdiqlash' }));
    expect(screen.getByRole('button', { name: 'Tasdiqlash' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Qayta yuborish' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Tasdiqlash' }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('accepts only digits in the code field and enables the button at exactly 6', async () => {
    fetchMock.mockResolvedValueOnce(codeSent());
    renderPage();
    const codeField = await sendCode();
    const confirm = screen.getByRole('button', { name: 'Tasdiqlash' });
    expect(confirm).toBeDisabled();
    await user.type(codeField, 'a1b2-3 4');
    expect(codeField).toHaveValue('1234');
    expect(confirm).toBeDisabled();
    await user.type(codeField, '5678');
    expect(codeField).toHaveValue('123456');
    expect(confirm).toBeEnabled();
  });

  it('takes a pasted code with spaces as six digits', async () => {
    fetchMock.mockResolvedValueOnce(codeSent());
    renderPage();
    const codeField = await sendCode();
    await user.paste('123 456');
    expect(codeField).toHaveValue('123456');
    expect(screen.getByRole('button', { name: 'Tasdiqlash' })).toBeEnabled();
  });

  it('goes back with "Emailni o\'zgartirish", keeps what was typed and focuses the email', async () => {
    fetchMock.mockResolvedValueOnce(codeSent());
    renderPage();
    await user.click(screen.getByLabelText('Men ustaman'));
    await sendCode();
    await user.click(screen.getByRole('button', { name: "Emailni o'zgartirish" }));
    expect(screen.getByRole('heading', { name: "Ro'yxatdan o'tish" })).toBeInTheDocument();
    expect(screen.getByLabelText('Men ustaman')).toBeChecked();
    expect(screen.getByLabelText('Ism va familiya')).toHaveValue('Ali Valiyev');
    expect(screen.getByLabelText('Email')).toHaveValue('ali@misol.uz');
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(screen.getByLabelText('Telefon raqam')).toHaveValue('90 123 45 67');
    expect(screen.getByLabelText('Parol')).toHaveValue('sirli-parol-1');
  });

  it('asks the server again when the email was changed during the countdown', async () => {
    fetchMock.mockResolvedValueOnce(codeSent()).mockResolvedValueOnce(codeSent());
    renderPage();
    await sendCode();
    await user.click(screen.getByRole('button', { name: "Emailni o'zgartirish" }));
    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'vali@misol.uz');
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).email).toBe('vali@misol.uz');
    expect(await screen.findByText('vali@misol.uz manziliga kod yuborildi')).toBeInTheDocument();
  });

  it('treats the same email typed with capitals and spaces as unchanged during the countdown', async () => {
    fetchMock.mockResolvedValueOnce(codeSent());
    renderPage();
    await sendCode();
    await user.click(screen.getByRole('button', { name: "Emailni o'zgartirish" }));
    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), ' Ali@Misol.UZ ');
    await user.click(screen.getByRole('button', { name: 'Kod yuborish' }));
    expect(await screen.findByLabelText('Email kod')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('asks for an email and then a contact phone, with the phone explained', () => {
    renderPage();
    const email = screen.getByLabelText('Email');
    expect(email).toHaveAttribute('type', 'email');
    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(email).toHaveAttribute('placeholder', 'ism@gmail.com');
    const phone = screen.getByLabelText('Telefon raqam');
    expect(phone).toHaveAttribute('type', 'tel');
    expect(phone).toHaveAttribute('autocomplete', 'tel');
    expect(phone).toHaveAccessibleDescription("Usta siz bilan shu raqam orqali bog'lanadi");
    const names = screen.getAllByRole('textbox').map((field) => field.getAttribute('name'));
    expect(names).toEqual(['fullName', 'email', 'phone']);
  });

  it('shows a wrong-code error in the chosen language and keeps the code', async () => {
    localStorage.setItem('hs.lang', 'ru');
    fetchMock
      .mockResolvedValueOnce(codeSent())
      .mockResolvedValueOnce(json(400, { code: 'CODE_INVALID', message: "Kod noto'g'ri" }));
    renderPage();
    const codeField = await sendCode(ru);
    await user.type(codeField, '111111');
    await user.click(screen.getByRole('button', { name: ru.code.submit }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ru.errors.CODE_INVALID);
    expect(screen.queryByText("Kod noto'g'ri")).not.toBeInTheDocument();
    expect(codeField).toHaveValue('111111');
  });

  it.each([
    ['CODE_EXPIRED', 400, "Kod muddati tugadi. Yangi kod so'rang"],
    ['CODE_ATTEMPTS', 429, "Urinishlar tugadi. Yangi kod so'rang"],
  ] as const)('clears the code field when the code is dead (%s)', async (code, status, text) => {
    fetchMock
      .mockResolvedValueOnce(codeSent())
      .mockResolvedValueOnce(json(status, { code, message: text }));
    renderPage();
    const codeField = await sendCode();
    await user.type(codeField, '222222');
    await user.click(screen.getByRole('button', { name: 'Tasdiqlash' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(codeField).toHaveValue('');
    expect(codeField).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Tasdiqlash' })).toBeDisabled();
  });

  it('counts down before the code can be sent again, then sends the same data again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    fetchMock.mockResolvedValueOnce(codeSent()).mockResolvedValueOnce(codeSent());
    renderPage();
    const codeField = await sendCode();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('button', { name: 'Qayta yuborish — 1:00' })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('button', { name: 'Qayta yuborish — 0:59' })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(59_000);
    });
    const resend = screen.getByRole('button', { name: 'Qayta yuborish' });
    expect(resend).toBeEnabled();
    await user.click(resend);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/register/start',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(stepOneBody) }),
    );
    expect(await screen.findByRole('button', { name: 'Qayta yuborish — 1:00' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Yangi kod yuborildi');
    expect(codeField).toHaveFocus();
  });

  it('waits as long as the server says when it is too early to resend', async () => {
    fetchMock
      .mockResolvedValueOnce(codeSent(0))
      .mockResolvedValueOnce(
        json(429, { code: 'CODE_RESEND_WAIT', message: "Yangi kodni biroz keyin so'rang", retryIn: 42 }),
      );
    renderPage();
    await sendCode();
    await user.click(screen.getByRole('button', { name: 'Qayta yuborish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Yangi kodni biroz keyin so'rang");
    expect(screen.getByRole('button', { name: 'Qayta yuborish — 0:42' })).toBeDisabled();
  });

  it('shows the password hint', () => {
    renderPage();
    expect(screen.getByText('Kamida 8 ta belgi')).toBeInTheDocument();
  });

  it('names the role group and keeps both radios inside it', () => {
    renderPage();
    const group = screen.getByRole('group', { name: "Kim sifatida ro'yxatdan o'tasiz?" });
    expect(within(group).getAllByRole('radio')).toHaveLength(2);
    expect(within(group).getByLabelText('Men mijozman')).toBeInTheDocument();
    expect(within(group).getByLabelText('Men ustaman')).toBeInTheDocument();
  });
});

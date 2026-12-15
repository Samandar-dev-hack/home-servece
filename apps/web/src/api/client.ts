import { uz } from '../i18n/uz';

export class ApiError extends Error {
  status: number;
  code: string;
  retryIn?: number;

  constructor(status: number, code: string, message: string, retryIn?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryIn = retryIn;
  }
}

type RequestOptions = { method?: string; body?: unknown };

export async function api<T>(path: string, init: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: init.method ?? 'GET',
      credentials: 'same-origin',
      headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', uz.errors.NETWORK);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const body = (data ?? {}) as { code?: unknown; message?: unknown; retryIn?: unknown };
    throw new ApiError(
      response.status,
      typeof body.code === 'string' ? body.code : 'UNKNOWN',
      typeof body.message === 'string' ? body.message : '',
      typeof body.retryIn === 'number' ? body.retryIn : undefined,
    );
  }

  return data as T;
}

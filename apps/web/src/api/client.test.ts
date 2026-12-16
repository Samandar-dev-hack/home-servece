import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiUpload } from './client';

const fetchMock = vi.fn();

describe('apiUpload', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('sends the file itself with its own content type', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ photo: { id: 7 } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const file = new File(['abc'], 'kran.png', { type: 'image/png' });
    await expect(apiUpload<{ photo: { id: number } }>('/orders/3/photos', file)).resolves.toEqual({
      photo: { id: 7 },
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/orders/3/photos');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'image/png' });
    expect(init.body).toBe(file);
  });

  it('turns a server error into an ApiError with its code', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ code: 'PHOTO_LIMIT', message: "Ko'pi bilan 3 ta rasm qo'shish mumkin" }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const error = await apiUpload('/orders/3/photos', new File(['a'], 'a.png', { type: 'image/png' })).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('PHOTO_LIMIT');
    expect((error as ApiError).status).toBe(400);
  });

  it('reports a lost connection as NETWORK', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const error = await apiUpload('/orders/3/photos', new File(['a'], 'a.png', { type: 'image/png' })).catch(
      (caught: unknown) => caught,
    );
    expect((error as ApiError).code).toBe('NETWORK');
  });
});

import { createApp } from '../src/app.factory';

describe('JWT_SECRET', () => {
  const original = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.JWT_SECRET = original;
  });

  it('stops the app when it is missing', async () => {
    delete process.env.JWT_SECRET;
    await expect(createApp()).rejects.toThrow(/JWT_SECRET/);
  });

  it('stops the app when it is shorter than 32 characters', async () => {
    process.env.JWT_SECRET = 'a'.repeat(31);
    await expect(createApp()).rejects.toThrow(/JWT_SECRET/);
  });
});

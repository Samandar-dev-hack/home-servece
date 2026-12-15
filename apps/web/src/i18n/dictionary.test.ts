import { describe, expect, it } from 'vitest';
import type { Dictionary } from './index';
import { uz } from './uz';

describe('Dictionary', () => {
  it('accepts a dictionary with the same keys and different strings', () => {
    const other: Dictionary = {
      ...uz,
      common: { ...uz.common, retry: 'Retry' },
      customer: { ...uz.customer, greeting: (name: string) => `Hello, ${name}` },
    };
    expect(other.common.retry).toBe('Retry');
    expect(other.customer.greeting('Ali')).toBe('Hello, Ali');
  });
});

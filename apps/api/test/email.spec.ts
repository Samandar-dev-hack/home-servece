import { normalizeEmail } from '../src/auth/email';

describe('normalizeEmail', () => {
  it.each([
    ['ali@example.com', 'ali@example.com'],
    ['  Ali.Valiyev@Example.COM ', 'ali.valiyev@example.com'],
    ['ALI+usta@mail.example.uz', 'ali+usta@mail.example.uz'],
    ['a_b-c@sub-domain.example.org', 'a_b-c@sub-domain.example.org'],
    ['x@y.z', 'x@y.z'],
  ])('normalizes %j', (input, expected) => expect(normalizeEmail(input)).toBe(expected));

  it('accepts exactly 254 characters and rejects 255', () => {
    const domain = `${'d'.repeat(60)}.${'e'.repeat(60)}.${'f'.repeat(60)}.uz`;
    const at254 = `${'a'.repeat(254 - domain.length - 1)}@${domain}`;
    expect(at254).toHaveLength(254);
    expect(normalizeEmail(at254)).toBe(at254);
    expect(normalizeEmail(`a${at254}`)).toBeNull();
  });

  it('measures the length after trimming', () => {
    const domain = `${'d'.repeat(60)}.${'e'.repeat(60)}.${'f'.repeat(60)}.uz`;
    const at254 = `${'a'.repeat(254 - domain.length - 1)}@${domain}`;
    expect(normalizeEmail(`   ${at254}   `)).toBe(at254);
  });

  it.each([
    '',
    '   ',
    'ali',
    'ali@',
    '@example.com',
    'ali@example',
    'ali@@example.com',
    'ali@exa@mple.com',
    'ali @example.com',
    'ali@exa mple.com',
    'ali@.example.com',
    'ali@example.com.',
    'ali@example..com',
    'ali@-example.com',
    'ali@example-.com',
    'ali\n@example.com',
    'ali@example.com\nBcc: b@example.com',
    '<ali@example.com>',
    'Ali <ali@example.com>',
    'ali,vali@example.com',
    'ali;vali@example.com',
    'али@пример.уз',
    '+998901234567',
    '90 123 45 67',
  ])('rejects %j', (input) => expect(normalizeEmail(input)).toBeNull());
});

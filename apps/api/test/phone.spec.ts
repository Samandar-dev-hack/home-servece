import { normalizePhone } from '../src/auth/phone';

describe('normalizePhone', () => {
  it.each([
    ['+998901234567', '+998901234567'],
    ['998901234567', '+998901234567'],
    ['90 123 45 67', '+998901234567'],
    ['(90) 123-45-67', '+998901234567'],
    ['  +998 90 123 45 67 ', '+998901234567'],
  ])('normalizes %s', (input, expected) => expect(normalizePhone(input)).toBe(expected));

  it.each([
    '',
    'abc',
    '90123456',
    '8901234567',
    '+7 901 234 56 78',
    '+9989012345678',
    '+998 90 123 45 6a',
    '90+123 45 67 8',
    '+7 901 234 56',
    '+1 234 567 890',
    '90\t123 45 67',
    '90\n1234567',
  ])('rejects %j', (input) => expect(normalizePhone(input)).toBeNull());
});

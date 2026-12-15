const SEPARATORS = /[ \-()]/g;
const INTERNATIONAL = /^\+998[0-9]{9}$/;
const NATIONAL = /^(?:998[0-9]{9}|[0-9]{9})$/;
const ALLOWED = /^\+?[0-9 \-()]*$/;

export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!ALLOWED.test(trimmed)) return null;
  const compact = trimmed.replace(SEPARATORS, '');
  if (compact.startsWith('+')) return INTERNATIONAL.test(compact) ? compact : null;
  if (!NATIONAL.test(compact)) return null;
  return compact.length === 9 ? `+998${compact}` : `+${compact}`;
}

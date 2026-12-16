import { ApiError } from '../api/client';

export function fieldError(error: unknown, codes: string[], id: string) {
  return error instanceof ApiError && codes.includes(error.code)
    ? { describedBy: id, 'aria-invalid': true as const }
    : {};
}

export function FormError({ message, id }: { message?: string; id?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} role="alert" className="m-0 text-sm font-medium text-error">
      {message}
    </p>
  );
}

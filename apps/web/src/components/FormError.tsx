export function FormError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p role="alert" className="m-0 text-sm font-medium text-error">
      {message}
    </p>
  );
}

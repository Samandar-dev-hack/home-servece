export function passwordScore(password: string): number {
  if (!password) {
    return 0;
  }
  let score = 1;
  if (password.length >= 8) {
    score += 1;
  }
  if (/\d/.test(password) && /\D/.test(password)) {
    score += 1;
  }
  if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) {
    score += 1;
  }
  return Math.min(4, score);
}

const tones = ['bg-error', 'bg-accent', 'bg-brand', 'bg-ok'];

export function PasswordStrength({ password }: { password: string }) {
  const score = passwordScore(password);
  return (
    <div aria-hidden="true" data-score={score} className="-mt-2 grid grid-cols-4 gap-1.5">
      {[0, 1, 2, 3].map((index) => (
        <span key={index} className="h-1.5 overflow-hidden rounded-full bg-line">
          <span
            className={`block h-full rounded-full transition-[width] duration-300 ${tones[score - 1] ?? ''}`}
            style={{ width: index < score ? '100%' : '0%' }}
          />
        </span>
      ))}
    </div>
  );
}

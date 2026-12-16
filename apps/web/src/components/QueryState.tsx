import { errorText } from '../api/errors';
import { useT } from '../i18n/LanguageProvider';
import { Button } from './Button';
import { FormError } from './FormError';

export function Loading() {
  const t = useT();
  return (
    <p role="status" className="m-0 text-base text-muted">
      {t.loading}
    </p>
  );
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-3">
      <FormError message={errorText(error, t)} />
      <Button variant="outline" onClick={onRetry}>
        {t.common.retry}
      </Button>
    </div>
  );
}

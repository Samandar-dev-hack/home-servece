import { useId, useRef, type KeyboardEvent } from 'react';
import { useT } from '../i18n/LanguageProvider';
import { accents, useTheme, type Accent } from '../theme/ThemeProvider';

const swatchColors: Record<Accent, string> = {
  kok: '#1A56FF',
  zumrad: '#0C7C5F',
  binafsha: '#6D4AFF',
  olovrang: '#C2410C',
  pushti: '#C2255C',
  firuza: '#0E7490',
};

export function AccentPicker() {
  const t = useT();
  const { accent, setAccent } = useTheme();
  const titleId = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (event: KeyboardEvent, index: number) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0) {
      return;
    }
    event.preventDefault();
    const next = accents[(index + step + accents.length) % accents.length];
    setAccent(next);
    buttons.current[accents.indexOf(next)]?.focus();
  };

  return (
    <section className="glass rise box-border flex flex-col gap-3 rounded-[22px] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={titleId} className="m-0 font-display text-base font-bold">
          {t.accent.title}
        </h2>
        <span className="text-sm font-semibold text-brand-ink">{t.accent.names[accent]}</span>
      </div>
      <div role="radiogroup" aria-labelledby={titleId} className="flex items-center justify-between gap-2">
        {accents.map((name, index) => {
          const checked = name === accent;
          return (
            <button
              key={name}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={t.accent.names[name]}
              tabIndex={checked ? 0 : -1}
              onClick={() => setAccent(name)}
              onKeyDown={(event) => move(event, index)}
              className="swatch flex size-11 shrink-0 items-center justify-center rounded-full border-0 p-0"
              style={{
                background: swatchColors[name],
                boxShadow: checked
                  ? `0 0 0 3px var(--color-surface), 0 0 0 5px ${swatchColors[name]}`
                  : '0 2px 6px -2px rgb(11 27 63 / 0.35)',
              }}
            >
              {checked && (
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="pop"
                >
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

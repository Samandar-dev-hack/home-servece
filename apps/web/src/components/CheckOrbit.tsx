const tiles = [
  'top-0 left-1/2 -translate-x-1/2',
  'top-1/2 right-0 -translate-y-1/2',
  'bottom-0 left-1/2 -translate-x-1/2',
  'top-1/2 left-0 -translate-y-1/2',
];

export function CheckOrbit({ done }: { done: boolean }) {
  if (done) {
    return (
      <div aria-hidden="true" className="mx-auto flex size-[76px] items-center justify-center">
        <span className="pop flex size-14 items-center justify-center rounded-[18px] bg-ok text-white shadow-[0_0_0_6px_rgb(23_117_74/0.18),0_14px_30px_-10px_rgb(23_117_74/0.8)]">
          <svg
            viewBox="0 0 24 24"
            width="30"
            height="30"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="relative mx-auto size-[76px]">
      <div className="orbit absolute inset-0">
        {tiles.map((place, index) => (
          <span
            key={place}
            className={`orbit-tile absolute box-border flex size-[30px] items-center justify-center rounded-[10px] border-[1.5px] border-accent bg-surface shadow-[0_8px_18px_-8px_color-mix(in_srgb,var(--color-brand)_60%,transparent)] ${place}`}
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <span className="size-2.5 rounded-full bg-brand" />
          </span>
        ))}
      </div>
    </div>
  );
}

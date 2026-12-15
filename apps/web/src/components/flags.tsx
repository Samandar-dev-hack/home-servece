import type { ReactNode } from 'react';
import type { LanguageCode } from '../i18n/languages';

const uzbekStars = [
  [12.6, 1.6],
  [14.2, 1.6],
  [15.8, 1.6],
  [11, 3.2],
  [12.6, 3.2],
  [14.2, 3.2],
  [15.8, 3.2],
  [9.4, 4.8],
  [11, 4.8],
  [12.6, 4.8],
  [14.2, 4.8],
  [15.8, 4.8],
];

const tajikStars = [
  [12.1, 8.7],
  [12.8, 7.8],
  [13.8, 7.2],
  [15, 7],
  [16.2, 7.2],
  [17.2, 7.8],
  [17.9, 8.7],
];

const shapes: Record<LanguageCode, ReactNode> = {
  uz: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <rect width="30" height="6.4" fill="#0099B5" />
      <rect y="13.6" width="30" height="6.4" fill="#1EB53A" />
      <rect y="6.2" width="30" height="0.7" fill="#CE1126" />
      <rect y="13.1" width="30" height="0.7" fill="#CE1126" />
      <circle cx="5" cy="3.2" r="2.3" fill="#FFFFFF" />
      <circle cx="5.9" cy="3.2" r="2" fill="#0099B5" />
      {uzbekStars.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.45" fill="#FFFFFF" />
      ))}
    </>
  ),
  kk: (
    <>
      <rect width="30" height="20" fill="#00AFCA" />
      <path d="M2.4 0v20" stroke="#FEC50C" strokeWidth="1.2" strokeDasharray="1.2 0.8" />
      <circle cx="15" cy="8" r="4" fill="none" stroke="#FEC50C" strokeWidth="1.4" strokeDasharray="0.4 0.38" />
      <circle cx="15" cy="8" r="2.6" fill="#FEC50C" />
      <path
        d="M8.5 12.6C11 11.4 13.5 12.2 15 13.4 16.5 12.2 19 11.4 21.5 12.6 19 12.8 16.8 13.6 15 15.2 13.2 13.6 11 12.8 8.5 12.6Z"
        fill="#FEC50C"
      />
    </>
  ),
  ky: (
    <>
      <rect width="30" height="20" fill="#E8112D" />
      <circle cx="15" cy="10" r="5.2" fill="none" stroke="#FFEF00" strokeWidth="2.4" strokeDasharray="0.41 0.41" />
      <circle cx="15" cy="10" r="3.7" fill="#FFEF00" />
      <circle cx="15" cy="10" r="2.6" fill="none" stroke="#E8112D" strokeWidth="0.6" />
      <path
        d="M12.6 9.2h4.8M12.4 10h5.2M12.6 10.8h4.8M14.2 7.6v4.8M15 7.4v5.2M15.8 7.6v4.8"
        stroke="#E8112D"
        strokeWidth="0.35"
      />
    </>
  ),
  tg: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <rect width="30" height="5.7" fill="#CC0000" />
      <rect y="14.3" width="30" height="5.7" fill="#006600" />
      <path d="M13.3 11.4 13 9.6l1.2.9.8-1.5.8 1.5 1.2-.9-.3 1.8Z" fill="#F8C300" />
      {tajikStars.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.4" fill="#F8C300" />
      ))}
    </>
  ),
  ru: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <rect y="6.67" width="30" height="6.67" fill="#0039A6" />
      <rect y="13.33" width="30" height="6.67" fill="#D52B1E" />
    </>
  ),
  en: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0l30 20M30 0L0 20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0 0l30 20M30 0L0 20" stroke="#C8102E" strokeWidth="1.3" />
      <path d="M15 0v20M0 10h30" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M15 0v20M0 10h30" stroke="#C8102E" strokeWidth="3.6" />
    </>
  ),
};

export function Flag({ code }: { code: LanguageCode }) {
  return (
    <svg
      viewBox="0 0 30 20"
      width="24"
      height="16"
      aria-hidden="true"
      className="shrink-0 rounded-[3px] ring-1 ring-ink/15"
    >
      {shapes[code]}
    </svg>
  );
}

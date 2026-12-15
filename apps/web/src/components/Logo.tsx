export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true">
      <rect width="96" height="96" rx="24" fill="#1A56FF" />
      <path
        d="M20 46 L48 22 L76 46"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 44 V69 Q28 75 34 75 H62 Q68 75 68 69 V44"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points="53,34 38,55 47.5,55 44,68 59,47 49.5,47"
        fill="#FFD60A"
        stroke="#FFD60A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

import type { CSSProperties } from 'react';

const colors = ['#1A56FF', '#FFD60A', '#6690FF', '#17754A', '#FFE680'];
const COUNT = 22;

const pieces = Array.from({ length: COUNT }, (_, index) => {
  const angle = (index / COUNT) * Math.PI * 2;
  const reach = 110 + ((index * 37) % 70);
  return {
    style: {
      background: colors[index % colors.length],
      animationDelay: `${300 + (index % 5) * 40}ms`,
      '--x': `${Math.round(Math.cos(angle) * reach)}px`,
      '--y': `${Math.round(Math.sin(angle) * reach * 0.8 + 60)}px`,
      '--r': `${(index * 97) % 540}deg`,
    } as CSSProperties,
    wide: index % 3 === 0,
  };
});

export function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute top-[72px] left-1/2 z-10 size-0">
      {pieces.map((piece, index) => (
        <span key={index} className={`confetti ${piece.wide ? 'h-2 w-3' : 'size-2'}`} style={piece.style} />
      ))}
    </div>
  );
}

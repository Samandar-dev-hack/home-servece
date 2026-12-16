import { useEffect, useRef, useState } from 'react';

export type MascotMood = 'happy' | 'sad';

type Look = { x: number; y: number };

const EYES = [36, 60];
const EYE_Y = 56;

function isTypingField(target: EventTarget | null): target is HTMLInputElement {
  return target instanceof HTMLInputElement && target.type !== 'radio' && target.type !== 'checkbox';
}

export function Mascot({ mood }: { mood?: MascotMood }) {
  const ref = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState<Look>({ x: 0, y: 0 });
  const [shy, setShy] = useState(false);

  useEffect(() => {
    const aim = (px: number, py: number) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) {
        return;
      }
      const dx = px - (box.left + box.width / 2);
      const dy = py - (box.top + box.height / 2);
      const length = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, length / 160);
      setLook({ x: (dx / length) * reach, y: (dy / length) * reach });
    };
    const follow = (event: Event) => {
      const field = event.target;
      if (!isTypingField(field)) {
        return;
      }
      if (field.type === 'password') {
        setShy(true);
        return;
      }
      setShy(false);
      const box = field.getBoundingClientRect();
      const ratio = Math.min(1, field.value.length / 28);
      aim(box.left + 16 + ratio * (box.width - 32), box.top + box.height / 2);
    };
    const rest = (event: FocusEvent) => {
      if (isTypingField(event.target)) {
        setShy(false);
        setLook({ x: 0, y: 0 });
      }
    };
    const pointer = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && !isTypingField(document.activeElement)) {
        aim(event.clientX, event.clientY);
      }
    };
    document.addEventListener('focusin', follow);
    document.addEventListener('input', follow);
    document.addEventListener('focusout', rest);
    window.addEventListener('pointermove', pointer);
    return () => {
      document.removeEventListener('focusin', follow);
      document.removeEventListener('input', follow);
      document.removeEventListener('focusout', rest);
      window.removeEventListener('pointermove', pointer);
    };
  }, []);

  const state = mood ?? (shy ? 'shy' : 'open');
  const pupil = state === 'sad' ? { x: 0, y: 0.8 } : look;

  return (
    <div ref={ref} aria-hidden="true" data-mood={state} className="mascot mx-auto size-[76px]">
      <svg viewBox="0 0 96 96" width="76" height="76">
        <defs>
          <linearGradient id="mascot-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4F7DFF" />
            <stop offset="1" stopColor="#1240D6" />
          </linearGradient>
        </defs>
        <rect width="96" height="96" rx="28" fill="url(#mascot-body)" />
        <path
          d="M24 38 L48 18 L72 38"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
        />
        {state === 'sad' && (
          <g stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round">
            <path d="M27 42 L43 46" />
            <path d="M69 42 L53 46" />
          </g>
        )}
        <g className={state === 'open' ? 'mascot-blink' : undefined}>
          {EYES.map((cx) =>
            state === 'shy' ? (
              <path
                key={cx}
                d={`M${cx - 8} ${EYE_Y} h16`}
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
              />
            ) : state === 'happy' ? (
              <path
                key={cx}
                d={`M${cx - 8} ${EYE_Y + 3} q8 -11 16 0`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
              />
            ) : (
              <g key={cx}>
                <circle cx={cx} cy={EYE_Y} r="9.5" fill="#FFFFFF" />
                <circle
                  cx={cx + pupil.x * 4.5}
                  cy={EYE_Y + pupil.y * 4.5}
                  r="4.4"
                  fill="#0B1B3F"
                  className="mascot-pupil"
                />
              </g>
            ),
          )}
        </g>
        <polygon
          points="50,66 42,77 47,77 45,84 53,73 48,73"
          fill="#FFD60A"
          stroke="#FFD60A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

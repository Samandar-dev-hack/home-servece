import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../motion';
import { Logo } from './Logo';

const KEY = 'hs.splash';

function shouldShow(): boolean {
  if (prefersReducedMotion()) {
    return false;
  }
  try {
    return sessionStorage.getItem(KEY) !== '1';
  } catch {
    return false;
  }
}

export function Splash() {
  const [visible, setVisible] = useState(shouldShow);
  useEffect(() => {
    if (!visible) {
      return;
    }
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [visible]);
  if (!visible) {
    return null;
  }
  return (
    <div aria-hidden="true" className="splash" onClick={() => setVisible(false)}>
      <span className="splash-glow" />
      <span className="splash-logo">
        <Logo size={88} />
      </span>
      <span className="splash-name font-display">Home Service</span>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

function pageHeading(): HTMLElement | null {
  return document.querySelector<HTMLElement>('main h1');
}

function focus(heading: HTMLElement) {
  if (!heading.hasAttribute('tabindex')) {
    heading.tabIndex = -1;
  }
  heading.focus();
}

export function RouteFocus() {
  const { pathname } = useLocation();
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) {
      return;
    }
    previous.current = pathname;
    const heading = pageHeading();
    if (heading) {
      focus(heading);
      return;
    }
    const observer = new MutationObserver(() => {
      const active = document.activeElement;
      if (active && active !== document.body) {
        observer.disconnect();
        return;
      }
      const late = pageHeading();
      if (late) {
        observer.disconnect();
        focus(late);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}

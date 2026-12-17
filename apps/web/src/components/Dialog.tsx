import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), textarea:not([disabled]), a[href], input:not([disabled]), select:not([disabled])',
    ),
  );
}

export function Dialog({
  title,
  busy,
  onClose,
  initialFocus,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  initialFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const titleId = useId();
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null);
  const closeRef = useRef(() => {});
  closeRef.current = () => {
    if (!busy) {
      onClose();
    }
  };

  useEffect(() => {
    const target = initialFocus?.current ?? (dialogRef.current ? focusables(dialogRef.current)[0] : null);
    target?.focus();
  }, []);

  useEffect(() => {
    const overlay = overlayRef.current;
    const hidden = Array.from(document.body.children).filter(
      (element) => element !== overlay && !element.hasAttribute('inert'),
    );
    hidden.forEach((element) => element.setAttribute('inert', ''));
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onDocumentKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      const dialog = dialogRef.current;
      if (event.key === 'Tab' && dialog && !dialog.contains(document.activeElement)) {
        event.preventDefault();
        focusables(dialog)[0]?.focus();
      }
    };
    document.addEventListener('keydown', onDocumentKey);
    return () => {
      document.removeEventListener('keydown', onDocumentKey);
      hidden.forEach((element) => element.removeAttribute('inert'));
      document.body.style.overflow = overflow;
      const opener = openerRef.current;
      const active = document.activeElement;
      const lost = !active || active === document.body || !active.isConnected;
      if (lost && opener?.isConnected) {
        opener.focus();
      }
    };
  }, []);

  const close = () => closeRef.current();

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }
    const items = focusables(dialogRef.current);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#0b1b3f]/45 p-3 font-sans text-ink sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="rise box-border flex max-h-full w-full max-w-[420px] flex-col gap-4 overflow-y-auto rounded-[26px] border border-line bg-surface p-5 shadow-2xl"
      >
        <h2 id={titleId} className="m-0 font-display text-xl leading-snug font-semibold">
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

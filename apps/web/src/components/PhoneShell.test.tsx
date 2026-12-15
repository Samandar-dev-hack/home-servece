import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhoneFrameGate } from './PhoneShell';

function stubViewport(wide: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: wide && query === '(min-width: 768px) and (min-height: 700px)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

function renderGate() {
  return render(
    <PhoneFrameGate>
      <p>real app</p>
    </PhoneFrameGate>,
  );
}

describe('phone frame on wide screens', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/kirish?x=1#top');
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('shows the app inside a phone iframe at the current URL with a caption', () => {
    stubViewport(true);
    renderGate();
    const frame = screen.getByTitle("Telefon ko'rinishi");
    expect(frame.tagName).toBe('IFRAME');
    expect(frame).toHaveAttribute('src', '/kirish?x=1#top');
    expect(frame).toHaveAttribute('width', '390');
    expect(frame).toHaveAttribute('height', '844');
    expect(screen.getAllByText("Telefon ko'rinishi").length).toBeGreaterThan(0);
    expect(screen.queryByText('real app')).not.toBeInTheDocument();
  });

  it('shows the normal app on a narrow window', () => {
    stubViewport(false);
    const { container } = renderGate();
    expect(screen.getByText('real app')).toBeInTheDocument();
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('shows the normal app inside a frame even when wide', () => {
    stubViewport(true);
    vi.spyOn(window, 'self', 'get').mockReturnValue({} as Window & typeof globalThis);
    const { container } = renderGate();
    expect(screen.getByText('real app')).toBeInTheDocument();
    expect(container.querySelector('iframe')).toBeNull();
    vi.restoreAllMocks();
  });

  it('writes the caption in the saved language and follows changes', () => {
    stubViewport(true);
    localStorage.setItem('hs.lang', 'ru');
    renderGate();
    expect(screen.getByTitle('Вид телефона')).toBeInTheDocument();
    act(() => {
      localStorage.setItem('hs.lang', 'en');
      window.dispatchEvent(new StorageEvent('storage', { key: 'hs.lang', newValue: 'en' }));
    });
    expect(screen.getByTitle('Phone view')).toBeInTheDocument();
  });
});

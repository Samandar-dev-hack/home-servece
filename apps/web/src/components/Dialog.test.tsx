import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';

function Opener({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const after = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ochish
      </button>
      <button type="button" ref={after}>
        Boshqa
      </button>
      {open && (
        <Dialog
          title="Sarlavha"
          busy={false}
          onClose={() => {
            onClose?.();
            setOpen(false);
          }}
        >
          <button type="button">Ichki</button>
        </Dialog>
      )}
    </>
  );
}

describe('Dialog', () => {
  it('gives the focus back to the button that opened it once the page is usable again', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    const opener = screen.getByRole('button', { name: 'Ochish' });
    await user.click(opener);
    expect(screen.getByRole('button', { name: 'Ichki' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(opener.closest('[inert]')).toBeNull();
  });

  it('still closes with Escape when the focus fell out of the dialog', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Opener onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Ochish' }));
    (document.activeElement as HTMLElement).blur();
    expect(document.body).toHaveFocus();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

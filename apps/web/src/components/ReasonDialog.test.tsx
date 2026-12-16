import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ReasonDialog } from './ReasonDialog';

const user = userEvent.setup();

function Page({ onSubmit = vi.fn() }: { onSubmit?: (reason: string) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <main>
      <h1>Buyurtma</h1>
      <button type="button" onClick={() => setOpen(true)}>
        Ochish
      </button>
      {open && (
        <ReasonDialog
          title="Bekor qilasizmi?"
          label="Sabab"
          confirmLabel="Bekor qilish"
          closeLabel="Yopish"
          requiredText="Sababini yozing"
          pending={false}
          error={null}
          onSubmit={onSubmit}
          onClose={() => setOpen(false)}
        />
      )}
    </main>
  );
}

describe('ReasonDialog', () => {
  it('ties the error text to the reason field', async () => {
    render(<Page />);
    const reason = screen.getByLabelText('Sabab');
    expect(reason).not.toHaveAccessibleDescription();
    await user.click(screen.getByRole('button', { name: 'Bekor qilish' }));
    expect(reason).toHaveAttribute('aria-invalid', 'true');
    expect(reason).toHaveAccessibleDescription('Sababini yozing');
  });

  it('makes the page behind inert and stops it scrolling while open', async () => {
    const { container } = render(<Page />);
    const dialog = screen.getByRole('dialog');
    expect(container).toHaveAttribute('inert');
    expect(dialog.closest('[inert]')).toBeNull();
    expect(document.body.style.overflow).toBe('hidden');
    await user.click(screen.getByRole('button', { name: 'Yopish' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(container).not.toHaveAttribute('inert');
    expect(document.body.style.overflow).toBe('');
  });

  it('leaves a part of the page that was already inert as it was', async () => {
    const other = document.createElement('div');
    other.setAttribute('inert', '');
    document.body.append(other);
    render(<Page />);
    await user.click(screen.getByRole('button', { name: 'Yopish' }));
    expect(other).toHaveAttribute('inert');
    other.remove();
  });
});

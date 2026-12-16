import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { AppProviders } from '../AppProviders';
import { AccentPicker } from './AccentPicker';

const user = userEvent.setup();

function renderPicker() {
  render(
    <AppProviders>
      <AccentPicker />
    </AppProviders>,
  );
}

describe('AccentPicker', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-accent');
    document.querySelector('meta[name="theme-color"]')?.remove();
  });

  it('paints the phone status bar in the chosen colour', async () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#000000';
    document.head.append(meta);
    renderPicker();
    expect(meta.content.toLowerCase()).toBe('#1a56ff');
    await user.click(screen.getByRole('radio', { name: 'Zumrad' }));
    expect(meta.content.toLowerCase()).toBe('#0c7c5f');
  });

  it('offers six colours with blue chosen by default', () => {
    renderPicker();
    const group = screen.getByRole('radiogroup', { name: 'Ilova rangi' });
    const swatches = screen.getAllByRole('radio');
    expect(group).toBeInTheDocument();
    expect(swatches.map((swatch) => swatch.getAttribute('aria-label'))).toEqual([
      "Ko'k",
      'Zumrad',
      'Binafsha',
      'Olovrang',
      'Pushti',
      'Firuza',
    ]);
    expect(screen.getByRole('radio', { name: "Ko'k" })).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.accent).toBe('kok');
  });

  it('changes the colour of the whole app at once and remembers it', async () => {
    renderPicker();
    await user.click(screen.getByRole('radio', { name: 'Zumrad' }));
    expect(screen.getByRole('radio', { name: 'Zumrad' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: "Ko'k" })).toHaveAttribute('aria-checked', 'false');
    expect(document.documentElement.dataset.accent).toBe('zumrad');
    expect(localStorage.getItem('hs.accent')).toBe('zumrad');
  });

  it('moves between colours with the arrow keys', async () => {
    renderPicker();
    screen.getByRole('radio', { name: "Ko'k" }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Firuza' })).toHaveFocus();
    expect(document.documentElement.dataset.accent).toBe('firuza');
  });

  it('starts from the saved colour and ignores an unknown one', () => {
    localStorage.setItem('hs.accent', 'pushti');
    renderPicker();
    expect(screen.getByRole('radio', { name: 'Pushti' })).toHaveAttribute('aria-checked', 'true');
  });
});

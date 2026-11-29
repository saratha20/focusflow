import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SideDoodles } from './SideDoodles';
import { OFFICIAL_DOODLES } from './officialDoodles';
import { PERSONAL_DOODLES } from './personalDoodles';

describe('welcome side pictures', () => {
  it('shows the six work pictures on the left', () => {
    render(<SideDoodles side="left" doodles={OFFICIAL_DOODLES} />);
    const names = [...screen.getByTestId('doodles-left').querySelectorAll('svg')].map((svg) =>
      svg.getAttribute('data-doodle'),
    );
    expect(names).toEqual(['laptop', 'coffee mug', 'calendar', 'sticky notes', 'pen', 'chart']);
  });

  it('shows the six personal pictures on the right', () => {
    render(<SideDoodles side="right" doodles={PERSONAL_DOODLES} />);
    expect(screen.getByTestId('doodles-right').querySelectorAll('svg')).toHaveLength(6);
  });

  it('is hidden from screen readers because it is only decoration', () => {
    render(<SideDoodles side="left" doodles={OFFICIAL_DOODLES} />);
    expect(screen.getByTestId('doodles-left')).toHaveAttribute('aria-hidden', 'true');
  });
});

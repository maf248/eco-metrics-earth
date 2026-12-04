import { render, screen } from '@testing-library/react';

import { GlambieCredit } from '@/components/glacier-melting/GlambieCredit';

describe('GlambieCredit', () => {
  it('should print the citation and link the WGMS data policy in a new tab', () => {
    render(<GlambieCredit citation="The GlaMBIE Team (2024)." testId="credit" />);

    expect(screen.getByTestId('credit')).toHaveTextContent(
      'Citation: The GlaMBIE Team (2024).Terms of use: WGMS data policy.',
    );
    const link = screen.getByRole('link', { name: 'WGMS data policy' });
    expect(link).toHaveAttribute('href', 'https://wgms.ch/data_policy/');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

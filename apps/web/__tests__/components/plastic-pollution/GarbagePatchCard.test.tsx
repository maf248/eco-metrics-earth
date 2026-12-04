import { render, screen } from '@testing-library/react';

import { GarbagePatchCard } from '@/components/plastic-pollution/GarbagePatchCard';

import { LEAKAGE, LEAKAGE_META } from '../../fixtures/plasticPollution';

describe('GarbagePatchCard', () => {
  it('should show the garbage patch figures and the Lebreton et al. citation', () => {
    render(<GarbagePatchCard patch={LEAKAGE.garbagePatch} meta={LEAKAGE_META} />);
    const card = screen.getByTestId('plastic-garbage-patch');

    expect(card).toHaveTextContent(
      'About 79,000 tonnes of plastic float in the patch, a lower bound (range 45,000 to 129,000)',
    );
    expect(card).toHaveTextContent('over 1.6 million km²');
    expect(card).toHaveTextContent('At least 46% of the mass is fishing nets');
    expect(card).toHaveTextContent('Microplastics are 94% of the pieces but 8% of the mass');
    expect(screen.getByTestId('plastic-garbage-patch-credit')).toHaveTextContent(/Lebreton/);
  });
});

import { render, screen, within } from '@testing-library/react';

import { FunnelStrip } from '@/components/plastic-pollution/FunnelStrip';
import { buildFunnel, deriveFunnelWaste } from '@/lib/plasticLeakage';

import { LEAKAGE, WASTE } from '../../fixtures/plasticPollution';

describe('FunnelStrip', () => {
  const funnelValues = () =>
    within(screen.getByTestId('plastic-funnel'))
      .getAllByRole('listitem')
      .map((item) => item.textContent ?? '');

  it('should read the five world steps in order and the microplastics aside', () => {
    render(<FunnelStrip funnel={buildFunnel(LEAKAGE, deriveFunnelWaste(WASTE, 2019), 'world')!} />);

    const values = funnelValues();
    expect(values).toHaveLength(5);
    ['353', '79', '19', '6.1', '1.7'].forEach((value, index) =>
      expect(values[index]).toContain(value),
    );
    expect(screen.getByTestId('plastic-funnel-side')).toHaveTextContent(
      /^Not part of these steps: 2\.7.Mt of microplastics.*In all, 22.*Mt leaked to nature in 2019\.$/,
    );
  });

  it('should name the steps as an ordered list with the year in its name', () => {
    render(<FunnelStrip funnel={buildFunnel(LEAKAGE, deriveFunnelWaste(WASTE, 2019), 'world')!} />);

    expect(
      screen.getByRole('list', { name: /From plastic waste to plastic in the ocean, 2019/ }),
    ).toBeInTheDocument();
  });
});

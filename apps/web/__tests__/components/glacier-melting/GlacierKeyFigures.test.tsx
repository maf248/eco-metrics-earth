import { render, screen, within } from '@testing-library/react';

import { GlacierKeyFigures } from '@/components/glacier-melting/GlacierKeyFigures';
import type { GlacierMeltingSections } from '@/lib/glacierMeltingStructuredData';

import {
  GLOBAL_MASS_CHANGE,
  GLOBAL_MASS_CHANGE_META,
  REFERENCE_GLACIERS,
  REFERENCE_GLACIERS_META,
  SEA_ICE,
  SEA_ICE_META,
} from '../../fixtures/glacierMelting';

const ALL: GlacierMeltingSections = {
  globalMass: { data: GLOBAL_MASS_CHANGE, meta: GLOBAL_MASS_CHANGE_META },
  referenceGlaciers: { data: REFERENCE_GLACIERS, meta: REFERENCE_GLACIERS_META },
  seaIce: { data: SEA_ICE, meta: SEA_ICE_META },
};

describe('GlacierKeyFigures', () => {
  it('should show the reference glaciers, the world loss and the sea ice change, in that order', () => {
    render(<GlacierKeyFigures sections={ALL} />);

    const items = within(screen.getByTestId('glacier-key-figures')).getAllByRole('listitem');

    expect(items.map((item) => item.getAttribute('data-testid'))).toEqual([
      'glacier-key-figure-reference',
      'glacier-key-figure-global',
      'glacier-key-figure-sea-ice',
    ]);
    expect(items[0]).toHaveTextContent('31 m');
    expect(items[0]).toHaveTextContent('The biggest loss in one year was 2023 (−1.2 m w.e.)');
    expect(items[1]).toHaveTextContent('6,542 Gt');
    expect(items[1]).toHaveTextContent('231 Gt a year in 2000–2011 and 314 Gt a year in 2012–2023');
    expect(items[2]).toHaveTextContent('−36%');
    expect(items[2]).toHaveTextContent('7.21 million km² in 1979–1988 and 4.61 in 2017–2026');
  });

  it('should name the method and the source of every figure', () => {
    render(<GlacierKeyFigures sections={ALL} />);

    expect(screen.getByTestId('glacier-key-figure-reference')).toHaveTextContent(
      'divided by 0.9, the density of ice relative to water',
    );
    expect(screen.getByTestId('glacier-key-figure-global')).toHaveTextContent(
      'Source: GlaMBIE, published by World Glacier Monitoring Service',
    );
    expect(screen.getByTestId('glacier-key-figure-sea-ice')).toHaveTextContent(
      'Each period is the average of 10 Septembers',
    );
  });

  it('should leave out the figure of a section without data, and the panel when none has data', () => {
    const { rerender } = render(<GlacierKeyFigures sections={{ ...ALL, seaIce: undefined }} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByTestId('glacier-key-figure-sea-ice')).not.toBeInTheDocument();

    rerender(<GlacierKeyFigures sections={{}} />);

    expect(screen.queryByTestId('glacier-key-figures')).not.toBeInTheDocument();
  });
});

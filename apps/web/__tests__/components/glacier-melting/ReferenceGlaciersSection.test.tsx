import { render, screen, within } from '@testing-library/react';

import { ReferenceGlaciersSection } from '@/components/glacier-melting/ReferenceGlaciersSection';

import { REFERENCE_GLACIERS, REFERENCE_GLACIERS_META } from '../../fixtures/glacierMelting';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));

const renderSection = () =>
  render(
    <ReferenceGlaciersSection data={{ data: REFERENCE_GLACIERS, meta: REFERENCE_GLACIERS_META }} />,
  );

describe('ReferenceGlaciersSection', () => {
  it('should convert water equivalent to ice in the intro, from the payload', () => {
    renderSection();

    expect(
      screen.getByText(
        /28 m of water equivalent is about 31 m of ice, because ice is 0\.9 times as dense as water\./,
      ),
    ).toBeInTheDocument();
  });

  it('should explain the 1970 start and the sample size from the payload', () => {
    renderSection();

    expect(screen.getByTestId('reference-glaciers-caveat')).toHaveTextContent(
      `there are ${REFERENCE_GLACIERS.count[0]} reference glaciers in 1970 and ${REFERENCE_GLACIERS.count.at(-1)} in ${REFERENCE_GLACIERS.endYear}`,
    );
  });

  it('should end the table at −28.1 m w.e. and −31.2 m of ice, with the glacier count', () => {
    renderSection();

    const rows = screen.getAllByRole('row', { hidden: true });
    const last = within(rows[1]);

    expect(last.getByText(/^−28\.\d{2}$/, { selector: 'td' })).toBeInTheDocument();
    expect(last.getByText('−31.2', { selector: 'td' })).toBeInTheDocument();
    expect(
      last.getByText(String(REFERENCE_GLACIERS.count.at(-1)), { selector: 'td' }),
    ).toBeInTheDocument();
  });

  it('should credit WGMS with the citation and the license link', () => {
    renderSection();

    expect(screen.getByTestId('reference-glaciers-origin')).toHaveTextContent(
      'Fluctuations of Glaciers',
    );
    expect(screen.getByText(/Citation: WGMS \(2026\)/)).toBeInTheDocument();
  });

  it('should print the license once: in the data line, not again in the origin credit', () => {
    renderSection();

    const license = 'Open access with citation, CC BY 4.0 per the WGMS data policy';
    expect(screen.getByTestId('reference-glaciers-attribution')).toHaveTextContent(`(${license})`);
    expect(screen.getByTestId('reference-glaciers-origin')).not.toHaveTextContent(license);
    expect(screen.getByTestId('reference-glaciers-origin')).toHaveTextContent(
      'Data by the World Glacier Monitoring Service (WGMS) and the original investigators.',
    );
    expect(screen.getByTestId('reference-glaciers-origin').textContent).not.toMatch(
      /^World Glacier Monitoring Service/,
    );
    expect(screen.getAllByText(/Open access with citation/)).toHaveLength(1);
  });
});

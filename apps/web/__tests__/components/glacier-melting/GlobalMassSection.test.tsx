import { fireEvent, render, screen, within } from '@testing-library/react';

import { GlobalMassSection } from '@/components/glacier-melting/GlobalMassSection';

import { GLOBAL_MASS_CHANGE, GLOBAL_MASS_CHANGE_META } from '../../fixtures/glacierMelting';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="column-chart-stub" />,
}));

const renderSection = () =>
  render(<GlobalMassSection data={{ data: GLOBAL_MASS_CHANGE, meta: GLOBAL_MASS_CHANGE_META }} />);

describe('GlobalMassSection', () => {
  it('should start with bars by year and name the uncertainty level in the table header', () => {
    renderSection();

    expect(screen.getByRole('radio', { name: 'By year' })).toBeChecked();
    expect(screen.getByTestId('column-chart-stub')).toBeInTheDocument();
    expect(screen.getByText('± uncertainty (95% CI, Gt)')).toBeInTheDocument();
    expect(screen.getByTestId('glacier-uncertainty-note')).toHaveTextContent(
      'a 95% confidence interval',
    );
  });

  it('should remount the chart as an area and announce nothing but the view when toggled', () => {
    renderSection();

    fireEvent.click(screen.getByRole('radio', { name: 'Cumulative' }));

    expect(screen.queryByTestId('column-chart-stub')).not.toBeInTheDocument();
    expect(screen.getByTestId('line-chart-stub')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Showing the total mass change, added up year by year',
    );
  });

  it('should show both views in the table whatever the toggle says', () => {
    renderSection();
    const headers = (): string[] =>
      screen.getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent ?? '');
    const before = headers();

    fireEvent.click(screen.getByRole('radio', { name: 'Cumulative' }));

    expect(headers()).toEqual(before);
    expect(before).toEqual(
      expect.arrayContaining([
        'Mass change (Gt)',
        'Cumulative mass (Gt)',
        'Cumulative sea level rise (mm)',
      ]),
    );
  });

  it('should end the cumulative columns (newest year first) at −6,542 Gt and 18.1 mm of sea level rise', () => {
    renderSection();

    const rows = screen.getAllByRole('row', { hidden: true });
    const last = within(rows[1]);

    expect(last.getByRole('rowheader', { hidden: true })).toHaveTextContent('2023');
    expect(last.getByText('−6,542', { selector: 'td' })).toBeInTheDocument();
    expect(last.getByText('18.1', { selector: 'td' })).toBeInTheDocument();
  });

  it('should link the WGMS data policy next to the citation', () => {
    renderSection();

    expect(screen.getByRole('link', { name: 'WGMS data policy' })).toHaveAttribute(
      'href',
      'https://wgms.ch/data_policy/',
    );
  });
});

import { fireEvent, render, screen, within } from '@testing-library/react';

import { SeaIceSection } from '@/components/glacier-melting/SeaIceSection';

import { SEA_ICE, SEA_ICE_META } from '../../fixtures/glacierMelting';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));

const renderSection = (data = SEA_ICE) =>
  render(<SeaIceSection data={{ data, meta: SEA_ICE_META }} />);

describe('SeaIceSection', () => {
  it('should start with the Arctic and a heading per chart', () => {
    renderSection();

    expect(screen.getByRole('radio', { name: 'Arctic' })).toBeChecked();
    expect(
      screen.getByRole('heading', { level: 3, name: /^Arctic sea ice extent each day, 1978–2026/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: /^Arctic sea ice: lowest and highest extent/ }),
    ).toBeInTheDocument();
  });

  it('should announce a hemisphere change once, not once per chart', () => {
    renderSection();

    expect(screen.getAllByRole('status')).toHaveLength(1);
    fireEvent.click(screen.getByRole('radio', { name: 'Antarctic' }));

    const [announcement] = screen.getAllByRole('status');
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(announcement).toHaveTextContent('Showing Antarctic sea ice');
  });

  it('should drive both charts and both tables with the one toggle', () => {
    renderSection();

    fireEvent.click(screen.getByRole('radio', { name: 'Antarctic' }));

    expect(screen.getByRole('radio', { name: 'Antarctic' })).toBeChecked();
    expect(
      screen.getByRole('heading', { level: 3, name: /^Antarctic sea ice extent each day/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: /^Antarctic sea ice: lowest and highest/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('table', {
        name: /^Antarctic sea ice extent \(million km²\), most recent days first/,
        hidden: true,
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('sea-ice-latest')).toHaveTextContent('Latest day, ');
  });

  it('should describe the latest day against the average of that day and never say today', () => {
    renderSection();

    const sentence = screen.getByTestId('sea-ice-latest');

    expect(sentence).toHaveTextContent(
      /^Latest day, \d+ \w+ 2026: \d+\.\d{2} million km², \d+\.\d{2} million km² (below|above) the 1981–2010 average for that day\.$/,
    );
    expect(sentence.textContent).not.toMatch(/today/i);
  });

  it('should list at most 90 days, newest first, with the accurate note', () => {
    renderSection();

    const table = screen.getByRole('table', { name: /most recent days first/, hidden: true });
    const rows = within(table).getAllByRole('row', { hidden: true }).slice(1);

    expect(rows.length).toBeLessThanOrEqual(90);
    expect(screen.getByText('Showing the most recent 90 days')).toBeInTheDocument();
  });

  it('should show an em dash for a year without complete data in the extremes table', () => {
    const [arctic, antarctic] = SEA_ICE.hemispheres;
    const gap = {
      ...SEA_ICE,
      hemispheres: [
        {
          ...arctic,
          annual: {
            ...arctic.annual,
            minimum: arctic.annual.minimum.map((v, i) => (i === 3 ? null : v)),
          },
        },
        antarctic,
      ],
    };

    renderSection(gap);

    const table = screen.getByRole('table', {
      name: /lowest and highest daily extent/,
      hidden: true,
    });
    expect(within(table).getAllByText('—', { selector: 'td' }).length).toBeGreaterThan(0);
  });

  it('should state the record, the line key and the incomplete current year', () => {
    renderSection();

    expect(screen.getByTestId('sea-ice-record')).toHaveTextContent('on 16 September 2012');
    expect(screen.getByTestId('sea-ice-line-key')).toHaveTextContent('1981–2010 average');
    expect(screen.getByTestId('sea-ice-complete-year-note')).toHaveTextContent(
      '2026 is not complete yet',
    );
  });

  it('should name the producer only once in the credit and say how often the record is daily', () => {
    renderSection();

    expect(screen.getByTestId('sea-ice-origin').textContent).toMatch(/^Sea Ice Index/);
    expect(
      screen.getByText(/measured by satellite since 1978 \(every other day until 1987/),
    ).toBeInTheDocument();
  });
});

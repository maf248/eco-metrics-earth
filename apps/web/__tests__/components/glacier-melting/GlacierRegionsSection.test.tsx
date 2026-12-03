import { fireEvent, render, screen, within } from '@testing-library/react';

import { GlacierRegionsSection } from '@/components/glacier-melting/GlacierRegionsSection';

import { REGIONS, REGIONS_META } from '../../fixtures/glacierMelting';

jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-chart-stub" />,
}));

const renderSection = () =>
  render(<GlacierRegionsSection data={{ data: REGIONS, meta: REGIONS_META }} />);

const table = () => screen.getByRole('table', { name: /Glacier regions ranked by ice lost/ });
const rowNames = (): string[] =>
  within(table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelector('th')?.textContent ?? '');
const header = (name: RegExp) => within(table()).getByRole('columnheader', { name });

describe('GlacierRegionsSection', () => {
  it('should rank the 19 regions by thickness, Central Europe first', () => {
    renderSection();

    expect(rowNames()).toHaveLength(19);
    expect(rowNames()[0]).toBe('Central Europe');
    expect(rowNames()[18]).toBe('Antarctic and subantarctic');
    expect(within(table()).getAllByRole('row')[1]).toHaveTextContent('−25.5');
  });

  it('should say that two regions are not the ice sheets', () => {
    renderSection();

    expect(screen.getByTestId('glacier-regions-notes')).toHaveTextContent(
      '“Greenland periphery” and “Antarctic and subantarctic” are the glaciers around the ice sheets, not the ice sheets themselves.',
    );
  });

  it('should reorder by mass when the measure changes, Alaska first at −1,474 Gt', () => {
    renderSection();

    fireEvent.click(screen.getByRole('radio', { name: 'Mass (Gt)' }));

    expect(rowNames().slice(0, 3)).toEqual([
      'Alaska',
      'Greenland periphery',
      'Arctic Canada North',
    ]);
    expect(within(table()).getAllByRole('row')[1]).toHaveTextContent('−1,474');
    expect(header(/Mass/)).toHaveAttribute('aria-sort', 'ascending');
  });

  it('should move aria-sort to the pressed column and reverse the order on a second press', () => {
    renderSection();
    const initial = rowNames();
    expect(header(/Thickness/)).toHaveAttribute('aria-sort', 'ascending');
    expect(header(/Mass/)).not.toHaveAttribute('aria-sort');

    fireEvent.click(within(header(/Mass/)).getByRole('button'));

    expect(header(/Mass/)).toHaveAttribute('aria-sort', 'ascending');
    expect(header(/Thickness/)).not.toHaveAttribute('aria-sort');
    expect(rowNames()).not.toEqual(initial);
    expect(rowNames()[0]).toBe('Alaska');

    fireEvent.click(within(header(/Mass/)).getByRole('button'));

    expect(header(/Mass/)).toHaveAttribute('aria-sort', 'descending');
    expect(rowNames()[18]).toBe('Alaska');
  });

  it('should keep the rank of a region when the order is reversed', () => {
    renderSection();

    fireEvent.click(within(header(/Thickness/)).getByRole('button'));

    const first = within(table()).getAllByRole('row')[1];
    expect(first.querySelector('th')?.textContent).toBe('Antarctic and subantarctic');
    expect(first.querySelector('td')?.textContent).toBe('19');
  });

  it('should credit GlaMBIE with a link to the WGMS data policy', () => {
    renderSection();

    expect(screen.getByRole('link', { name: 'WGMS data policy' })).toHaveAttribute(
      'href',
      'https://wgms.ch/data_policy/',
    );
    expect(screen.getByTestId('glacier-regions-credit')).toHaveTextContent('Citation:');
  });

  it('should say how much ice each region lost, with the count and years of the payload', () => {
    renderSection();

    expect(
      screen.getByText(
        /How much ice each of the world.s 19 glacier regions lost from 2000 to\s+2023\./,
      ),
    ).toBeInTheDocument();
  });
});

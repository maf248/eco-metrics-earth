import { render, screen, within } from '@testing-library/react';

import { WaterFootprintContent } from '@/components/water-footprint/WaterFootprintContent';

import { WATER_FOOTPRINT_META, WATER_FOOTPRINT_PRODUCT } from '../../fixtures/waterFootprint';

const product = WATER_FOOTPRINT_PRODUCT;

describe('WaterFootprintContent', () => {
  it('should render the empty-state message when the BFF returns no products', () => {
    render(<WaterFootprintContent data={{ products: [] }} />);

    expect(screen.getByText('No water footprint data is currently available.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should render the table and footnote when products are provided', () => {
    render(<WaterFootprintContent data={{ products: [product] }} />);

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByText('Apples').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(
        /Equivalents are illustrative references: one average shower ≈ 65 L, one full bathtub ≈ 150 L/,
      ),
    ).toBeInTheDocument();
  });

  describe('source attribution note', () => {
    const publisher = {
      provider: 'Our World in Data',
      license: 'CC BY 4.0',
      sourceUrl: 'https://ourworldindata.org',
    };

    it('should name each distinct publisher once, with its license and a link to the data sources', () => {
      render(
        <WaterFootprintContent
          data={{
            products: [
              { ...product, publisher },
              { ...product, product: 'Pears', publisher },
            ],
          }}
        />,
      );

      const link = screen.getByRole('link', { name: 'All data sources' });
      expect(link).toHaveAttribute('href', '/data-sources');
      expect(link.parentElement).toHaveTextContent(
        'Some values are republished by Our World in Data (CC BY 4.0). All data sources',
      );
      expect(within(link.parentElement as HTMLElement).getAllByRole('link')).toHaveLength(2);
    });

    it('should show only the data sources link when no product has a publisher', () => {
      render(<WaterFootprintContent data={{ products: [product] }} />);

      const link = screen.getByRole('link', { name: 'All data sources' });
      expect(link.parentElement).toHaveTextContent(/^All data sources$/);
    });

    it('should say who compiled the data and when it was updated', () => {
      const { container } = render(
        <WaterFootprintContent data={{ products: [product], meta: WATER_FOOTPRINT_META }} />,
      );

      const note = screen.getByRole('link', { name: 'All data sources' }).parentElement;
      expect(note).toHaveTextContent(
        'Compiled by eco-metrics earth, updated Nov 30, 2026. All data sources',
      );
      expect(container.querySelector('time')).toHaveAttribute(
        'datetime',
        WATER_FOOTPRINT_META.source.lastUpdated,
      );
    });
  });

  describe('headings', () => {
    it('should head the note and the list', () => {
      render(<WaterFootprintContent data={{ products: [product] }} />);

      expect(
        screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent),
      ).toEqual(['How to compare these values', 'Water footprint by product']);
    });

    it('should have no heading without products', () => {
      render(<WaterFootprintContent data={{ products: [], meta: WATER_FOOTPRINT_META }} />);

      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    });
  });

  describe('structured data', () => {
    const datasets = (container: HTMLElement) =>
      container.querySelectorAll('script[type="application/ld+json"]');

    it('should declare one Dataset', () => {
      const { container } = render(
        <WaterFootprintContent data={{ products: [product], meta: WATER_FOOTPRINT_META }} />,
      );

      expect(datasets(container)).toHaveLength(1);
      expect(JSON.parse(datasets(container)[0].innerHTML)).toMatchObject({
        '@type': 'Dataset',
        url: expect.stringMatching(/\/water-footprint\/$/),
      });
    });

    it.each([
      ['attribution', { products: [product] }],
      ['products', { products: [], meta: WATER_FOOTPRINT_META }],
    ])('should declare no Dataset without %s', (_label, data) => {
      const { container } = render(<WaterFootprintContent data={data} />);

      expect(datasets(container)).toHaveLength(0);
    });
  });
});

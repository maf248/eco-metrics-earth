import { render, screen } from '@testing-library/react';

import { CategoryDataSkeleton } from '@/components/CategoryDataSkeleton';
import { ChartSkeleton } from '@/components/charts/ChartSkeleton';
import {
  CARD_CLASS_NAME,
  CATEGORY_CONTENT_CLASS_NAME,
  KEY_FIGURES_CLASS_NAME,
} from '@/lib/cardClassNames';
import { CATEGORY_SKELETONS, type SkeletonBlock } from '@/lib/categorySkeletons';
import type { EcoCategory } from '@eco-metrics/shared';

// A "coming soon" placeholder exists only as a test double: the skeleton record leaves out one
// category, so the placeholder behavior stays covered with every real category live.
jest.mock('@/lib/categorySkeletons', () => {
  const actual =
    jest.requireActual<typeof import('@/lib/categorySkeletons')>('@/lib/categorySkeletons');
  const { withoutCategory } = jest.requireActual<typeof import('../fixtures/withoutCategory')>(
    '../fixtures/withoutCategory',
  );
  return { ...actual, CATEGORY_SKELETONS: withoutCategory(actual.CATEGORY_SKELETONS) };
});

/** The copy that identifies a block in the rendered skeleton. */
function primaryText(block: SkeletonBlock): string {
  switch (block.kind) {
    case 'intro':
      return block.text;
    case 'keyFigures':
      return block.lead;
    case 'figureGrid':
      return block.figures[0].label;
    case 'explorer':
      return block.heading;
    case 'map':
      return block.title;
    case 'chart':
      return block.heading;
    case 'productList':
      return block.status;
  }
}

describe('CategoryDataSkeleton', () => {
  it.each(Object.keys(CATEGORY_SKELETONS) as EcoCategory[])(
    'should draw the blocks of %s in their declared order',
    (category) => {
      const { container } = render(<CategoryDataSkeleton category={category} />);
      const text = container.textContent ?? '';
      const positions = (CATEGORY_SKELETONS[category] ?? []).map((block) =>
        text.indexOf(primaryText(block)),
      );

      expect(positions.every((position) => position >= 0)).toBe(true);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
    },
  );

  it('should shape the ocean health region as intro, key figures and the first chart card', () => {
    const { container } = render(<CategoryDataSkeleton category="ocean-health" />);

    expect(CATEGORY_SKELETONS['ocean-health']?.map(({ kind }) => kind)).toEqual([
      'intro',
      'figureGrid',
      'chart',
    ]);
    expect(container.querySelectorAll('li')).toHaveLength(4);
    expect(container.querySelectorAll('[data-testid="chart-skeleton"]')).toHaveLength(1);
    expect(container.textContent).toContain('Daily sea surface temperature since 1979');
    // The method note of a figure and the note under the figures are reserved too.
    expect(container.textContent).toContain('the average of the same calendar day');
    expect(container.textContent).toContain('The two temperature anomalies');
  });

  it('should repeat the deforestation layout: explorer, change card with map, legend and ranking, cause card', () => {
    render(<CategoryDataSkeleton category="deforestation" />);

    expect(CATEGORY_SKELETONS.deforestation?.map(({ kind }) => kind)).toEqual([
      'intro',
      'keyFigures',
      'explorer',
      'map',
      'explorer',
    ]);
    expect(screen.getAllByTestId('chart-skeleton')).toHaveLength(3);
    const region = screen.getByTestId('category-data-skeleton');
    expect(region).toHaveTextContent('Forest change since 1990');
    expect(region).toHaveTextContent('−5 to +5%');
    expect(region).toHaveTextContent('View data table');
    expect(region).toHaveTextContent('Tree cover loss by cause');
  });

  it('should repeat the air quality layout: key figures and the map card', () => {
    render(<CategoryDataSkeleton category="air-quality" />);

    expect(CATEGORY_SKELETONS['air-quality']?.map(({ kind }) => kind)).toEqual([
      'intro',
      'keyFigures',
      'map',
    ]);
    const region = screen.getByTestId('category-data-skeleton');
    expect(region).toHaveTextContent('How clean is the air?');
    expect(region).toHaveTextContent('Yearly average, in micrograms per cubic meter');
    expect(region).toHaveTextContent('Meets guideline (≤ 5)');
  });

  it('should render nothing for a category without live data', () => {
    const { container } = render(<CategoryDataSkeleton category="reforestation" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('should hide the shapes from assistive technology', () => {
    render(<CategoryDataSkeleton category="co2-emissions" />);
    expect(screen.getByTestId('category-data-skeleton')).toHaveAttribute('aria-hidden', 'true');
  });

  it('should lay out its column and cards with the classes of the real content', () => {
    render(<CategoryDataSkeleton category="co2-emissions" />);
    const column = screen.getByTestId('category-data-skeleton').firstElementChild;
    expect(column).toHaveClass(...CATEGORY_CONTENT_CLASS_NAME.split(' '));
    const explorer = screen.getByTestId('chart-skeleton').parentElement;
    expect(explorer).toHaveClass(...CARD_CLASS_NAME.split(' '));
    const keyFigures = column?.querySelector(':scope > .text-center.bg-surface-card');
    expect(keyFigures).toHaveClass(...KEY_FIGURES_CLASS_NAME.split(' '));
  });

  it('should render one chart skeleton for an explorer', () => {
    render(<CategoryDataSkeleton category="co2-emissions" />);
    expect(screen.getAllByTestId('chart-skeleton')).toHaveLength(1);
  });

  it('should draw its text as bars with the copy hidden', () => {
    render(<CategoryDataSkeleton category="co2-emissions" />);
    expect(screen.getByText('Explore emissions by country')).toHaveClass('text-transparent');
  });

  it('should render a stacked chart and a donut for the energy explorer', () => {
    render(<CategoryDataSkeleton category="energy-sources" />);
    const [series, donut] = screen.getAllByTestId('chart-skeleton');
    expect(series.querySelector('path')).not.toBeNull();
    expect(donut.querySelector('circle')).not.toBeNull();
  });

  it('should render a product list in the wide container, with no chart', () => {
    render(<CategoryDataSkeleton category="water-footprint" />);
    const region = screen.getByTestId('category-data-skeleton');
    expect(screen.queryByTestId('chart-skeleton')).not.toBeInTheDocument();
    expect(region.firstElementChild).toHaveClass('max-w-6xl');
    expect(screen.getByText('How to compare these values')).toBeInTheDocument();
    expect(screen.getByText('Water footprint by product')).toBeInTheDocument();
  });
});

describe('ChartSkeleton', () => {
  it('should default to the silhouette of a series chart', () => {
    render(<ChartSkeleton />);
    const skeleton = screen.getByTestId('chart-skeleton');
    expect(skeleton.querySelector('path')).not.toBeNull();
    expect(skeleton).toHaveClass('motion-safe:animate-pulse');
  });

  it('should draw a ring for the donut variant', () => {
    render(<ChartSkeleton variant="donut" />);
    expect(screen.getByTestId('chart-skeleton').querySelector('circle')).not.toBeNull();
  });

  it('should keep the map aspect ratio for the map variant', () => {
    render(<ChartSkeleton variant="map" />);
    expect(screen.getByTestId('chart-skeleton')).toHaveClass('aspect-2238/1000');
  });

  it('should render the waste page as intro, key figures and a map card with a measure control', () => {
    render(<CategoryDataSkeleton category="waste-recycling" />);

    const map = screen.getByTestId('chart-skeleton');
    expect(map.parentElement?.parentElement).toHaveClass(...CARD_CLASS_NAME.split(' '));
    expect(screen.getByTestId('category-data-skeleton')).not.toHaveTextContent(
      /2\.33|0\.80|3\.49|130|46%|18%/,
    );
  });
});

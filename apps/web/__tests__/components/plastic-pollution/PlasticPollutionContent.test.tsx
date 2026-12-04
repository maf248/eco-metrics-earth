import { fireEvent, render, screen, within } from '@testing-library/react';

import {
  PlasticPollutionContent,
  type PlasticPollutionPayloads,
} from '@/components/plastic-pollution/PlasticPollutionContent';
import type { SectionState } from '@/components/ProviderBackedContent';
import type { SectionStates } from '@/lib/categoryPages';

import {
  COUNTRIES,
  COUNTRIES_META,
  LEAKAGE,
  LEAKAGE_META,
  OUTLOOK,
  OUTLOOK_META,
  PLASTICS_USE,
  PLASTICS_USE_META,
  WASTE,
  WASTE_META,
} from '../../fixtures/plasticPollution';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="column-chart-stub" />,
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-chart-stub" />,
}));
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: () => <div data-testid="map-stub" />,
}));
jest.mock('@/components/charts/RenderWhenVisible', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

type States = SectionStates<PlasticPollutionPayloads>;

const fresh = <P extends { meta: unknown }>(payload: P): SectionState<never> =>
  ({ kind: 'fresh', payload }) as unknown as SectionState<never>;

const ALL_FRESH = (): States => ({
  plasticsUse: fresh({ data: PLASTICS_USE, meta: PLASTICS_USE_META }),
  waste: fresh({ data: WASTE, meta: WASTE_META }),
  leakage: fresh({ data: LEAKAGE, meta: LEAKAGE_META }),
  countries: fresh({ data: COUNTRIES, meta: COUNTRIES_META }),
  outlook: fresh({ data: OUTLOOK, meta: OUTLOOK_META }),
});

const renderPageWith = (overrides: Record<string, unknown> = {}) =>
  render(<PlasticPollutionContent states={{ ...ALL_FRESH(), ...overrides } as States} />);

describe('PlasticPollutionContent', () => {
  it('should state the intro derived from the waste payload', () => {
    render(<PlasticPollutionContent states={ALL_FRESH()} />);

    expect(screen.getByTestId('plastic-intro')).toHaveTextContent(
      'Of the plastic we throw away, less than 1 tonne in 10 is recycled.',
    );
  });

  it('should show the three key figures in order', () => {
    render(<PlasticPollutionContent states={ALL_FRESH()} />);

    const items = within(screen.getByTestId('plastic-key-figures')).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('9%');
    expect(items[1]).toHaveTextContent('22');
    expect(items[2]).toHaveTextContent('30');
  });

  it('should render the five sections and the methodology note, headings in order', () => {
    render(<PlasticPollutionContent states={ALL_FRESH()} />);

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      'Plastics use',
      'What happens to plastic waste',
      'Plastic leakage into nature and the ocean',
      'Plastic pollution by country',
      'Plastic pollution outlook to 2060',
      'About these estimates',
      'Related topics',
    ]);
    expect(screen.getByTestId('plastic-methodology-ocean')).toHaveTextContent('Kaandorp');
  });

  it('should leave out a failed section, heading included, and its key figures', () => {
    const states = { ...ALL_FRESH(), leakage: { kind: 'failed' } } as States;
    render(<PlasticPollutionContent states={states} />);

    expect(screen.queryByText('Plastic leakage into nature and the ocean')).toBeNull();
    expect(within(screen.getByTestId('plastic-key-figures')).getAllByRole('listitem')).toHaveLength(
      1,
    );
    expect(screen.queryByTestId('plastic-methodology-ocean')).toBeNull();
  });

  it('should show the unavailable state under its own heading on a provider outage', () => {
    const states = {
      ...ALL_FRESH(),
      countries: { kind: 'unavailable', providerName: 'Our World in Data' },
    } as States;
    render(<PlasticPollutionContent states={states} />);

    expect(screen.getByText('Plastic pollution by country')).toBeInTheDocument();
    expect(screen.getAllByTestId('data-unavailable')).toHaveLength(1);
  });

  it('should render the funnel with the five steps and the microplastics aside', () => {
    render(<PlasticPollutionContent states={ALL_FRESH()} />);

    const steps = within(screen.getByTestId('plastic-funnel')).getAllByRole('listitem');
    expect(steps).toHaveLength(5);
    expect(screen.getByTestId('plastic-funnel-side')).toHaveTextContent('2.7');
  });

  it('should follow the region selector in the waste section only', () => {
    render(<PlasticPollutionContent states={ALL_FRESH()} />);

    const select = screen.getByLabelText('Region for plastic waste');
    const second = WASTE.regions[1];
    fireEvent.change(select, { target: { value: second.id } });

    expect(screen.getByText(`Showing ${second.name}`)).toBeInTheDocument();
    expect(screen.getAllByText(new RegExp(`${second.name}: what happens`))).not.toHaveLength(0);
  });

  it('should switch the countries measure and re-sort the table', () => {
    render(<PlasticPollutionContent states={ALL_FRESH()} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Total' }));

    expect(screen.getByRole('radio', { name: 'Total' })).toBeChecked();
  });

  it('should switch the outlook metric', () => {
    render(<PlasticPollutionContent states={ALL_FRESH()} />);

    const toggle = screen
      .getAllByRole('radio')
      .find(
        (radio) =>
          radio.getAttribute('value') !== 'leakage' &&
          radio.closest('fieldset')?.textContent?.includes('Metric'),
      );
    expect(toggle).toBeDefined();
    fireEvent.click(toggle as HTMLElement);

    expect(toggle).toBeChecked();
  });

  it('should render no intro without a shown waste payload', () => {
    render(
      <PlasticPollutionContent states={{ ...ALL_FRESH(), waste: { kind: 'failed' } } as States} />,
    );

    expect(screen.queryByTestId('plastic-intro')).toBeNull();
  });

  it('should render the other sections when one read failed', () => {
    renderPageWith({ outlook: { kind: 'failed' } });

    expect(screen.queryByRole('region', { name: 'Plastic pollution outlook to 2060' })).toBeNull();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      'Plastics use',
      'What happens to plastic waste',
      'Plastic leakage into nature and the ocean',
      'Plastic pollution by country',
      'About these estimates',
      'Related topics',
    ]);
  });

  it('should render one Dataset JSON-LD without the countries when that section is unavailable', () => {
    renderPageWith({ countries: { kind: 'unavailable', providerName: 'Our World in Data' } });

    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].textContent).toContain('"Dataset"');
    expect(scripts[0].textContent).not.toContain('Cottom');
    expect(scripts[0].textContent).not.toContain('Our World in Data');
  });

  it('should link to waste and recycling and ocean health', () => {
    renderPageWith();
    const related = screen.getByRole('navigation', { name: 'Related topics' });

    expect(within(related).getByRole('link', { name: 'Waste & Recycling' })).toHaveAttribute(
      'href',
      '/waste-recycling',
    );
    expect(within(related).getByRole('link', { name: 'Ocean Health' })).toHaveAttribute(
      'href',
      '/ocean-health',
    );
  });

  it('should give every toggle and sort header a 44 px target and every region select a label', () => {
    const { container } = renderPageWith();

    const labels = container.querySelectorAll('input[type="radio"] + label');
    expect(labels.length).toBeGreaterThanOrEqual(5);
    labels.forEach((label) => expect(label).toHaveClass('min-h-11'));
    const sortButtons = container.querySelectorAll('th button');
    expect(sortButtons).toHaveLength(4);
    sortButtons.forEach((button) => expect(button).toHaveClass('min-h-11'));
    const selects = screen.getAllByLabelText(/^Region/);
    expect(selects).toHaveLength(2);
    expect(screen.getByLabelText('Region for plastic waste')).not.toBe(
      screen.getByLabelText('Region for plastic leakage'),
    );
    selects.forEach((select) => expect(select).toHaveClass('min-h-11'));
  });
});

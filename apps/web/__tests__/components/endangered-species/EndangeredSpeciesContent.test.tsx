import { render, screen, within } from '@testing-library/react';

import {
  EndangeredSpeciesContent,
  type EndangeredSpeciesPayloads,
} from '@/components/endangered-species/EndangeredSpeciesContent';
import type { SectionStates } from '@/lib/categoryPages';

import {
  LIVING_PLANET_INDEX_PAYLOAD,
  RED_LIST_PAYLOAD,
  THREATENED_BY_COUNTRY_PAYLOAD,
} from '../../fixtures/endangeredSpecies';

jest.mock('@/lib/scrollRowIntoRegion', () => ({ scrollRowIntoRegion: jest.fn() }));
jest.mock('@/components/charts/LazyPieEChart', () => ({
  LazyPieEChart: () => <div data-testid="pie-stub" />,
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-stub" />,
}));
jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-stub" />,
}));
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: () => <div data-testid="map-stub" />,
}));

type States = SectionStates<EndangeredSpeciesPayloads>;

const FRESH: States = {
  redList: { kind: 'fresh', payload: RED_LIST_PAYLOAD },
  livingPlanetIndex: { kind: 'fresh', payload: LIVING_PLANET_INDEX_PAYLOAD },
  threatenedByCountry: { kind: 'fresh', payload: THREATENED_BY_COUNTRY_PAYLOAD },
};

const unavailable = (providerName: string) => ({ kind: 'unavailable', providerName }) as const;
const staleNotice = <P,>(providerName: string, payload: P) =>
  ({
    kind: 'stale-notice',
    providerName,
    fetchedAt: '2026-11-18T10:00:00.000Z',
    payload,
  }) as const;

const jsonLdBlocks = (container: HTMLElement): Element[] => [
  ...container.querySelectorAll('script[type="application/ld+json"]'),
];

const h2Texts = (): (string | null)[] =>
  screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

describe('EndangeredSpeciesContent', () => {
  it('should render the intro and the five blocks in order, with no state notice', () => {
    const { container } = render(<EndangeredSpeciesContent states={FRESH} />);

    expect(h2Texts()).toEqual([
      'Key figures',
      'IUCN Red List categories',
      'Species groups',
      'Living Planet Index',
      'Threatened species by country',
    ]);
    expect(screen.getByText(/How many species are threatened or extinct/)).toBeInTheDocument();
    expect(screen.queryByTestId('stale-data-notice')).not.toBeInTheDocument();
    expect(screen.queryByTestId('data-unavailable')).not.toBeInTheDocument();
    expect(container.querySelectorAll('main')).toHaveLength(0);
  });

  it('should show one always-visible legend table and three data table disclosures', () => {
    render(<EndangeredSpeciesContent states={FRESH} />);

    expect(screen.getAllByTestId('iucn-legend-table')).toHaveLength(1);
    expect(screen.getAllByText('View data table', { exact: false })).toHaveLength(3);
  });

  it('should credit GBIF with the IUCN origin, DOI and license next to each GBIF block', () => {
    render(<EndangeredSpeciesContent states={FRESH} />);

    const credits = screen.getAllByTestId('red-list-attribution');
    expect(credits).toHaveLength(3);
    for (const credit of credits) {
      expect(credit).toHaveTextContent('GBIF');
      expect(credit).toHaveTextContent('International Union for Conservation of Nature (IUCN)');
      expect(credit).toHaveTextContent('10.15468/0qnb58');
      expect(within(credit).getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute(
        'href',
        'https://creativecommons.org/licenses/by/4.0/',
      );
      expect(credit).toHaveTextContent('does not endorse');
    }
  });

  it('should credit WWF and ZSL with the trademark disclaimer and the World Bank origins', () => {
    render(<EndangeredSpeciesContent states={FRESH} />);

    expect(screen.getByTestId('lpi-attribution')).toHaveTextContent('Our World in Data');
    expect(screen.getByTestId('lpi-origin')).toHaveTextContent(
      'World Wildlife Fund and Zoological Society of London',
    );
    expect(screen.getByTestId('lpi-origin')).toHaveTextContent('does not imply endorsement');
    const map = screen.getByTestId('threatened-attribution');
    expect(map).toHaveTextContent('World Bank Open Data');
    expect(map).toHaveTextContent('UNEP-WCMC');
    expect(map).toHaveTextContent('FishBase');
    expect(screen.getByTestId('lpi-origin')).toHaveTextContent('Percentage changes are computed');
    const credits = within(map).getAllByTestId('threatened-origin');
    expect(credits).toHaveLength(2);
    for (const credit of credits) {
      expect(credit).toHaveTextContent('Totals and map classes are computed by eco-metrics earth.');
      expect(credit).toHaveTextContent('does not endorse this site');
    }
  });

  it('should render one Dataset JSON-LD with every origin when all sections are shown', () => {
    const { container } = render(<EndangeredSpeciesContent states={FRESH} />);

    const blocks = jsonLdBlocks(container);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].textContent).toContain('FishBase');
    expect(blocks[0].textContent).toContain('Living Planet Index');
  });
});

describe('EndangeredSpeciesContent: one provider section unavailable at a time', () => {
  it('should show one unavailable state under "IUCN Red List" when only GBIF is down', () => {
    const { container } = render(
      <EndangeredSpeciesContent states={{ ...FRESH, redList: unavailable('GBIF') }} />,
    );

    expect(h2Texts()).toEqual([
      'IUCN Red List',
      'Data temporarily unavailable',
      'Living Planet Index',
      'Threatened species by country',
    ]);
    expect(screen.getAllByTestId('data-unavailable')).toHaveLength(1);
    const region = screen.getByRole('region', { name: 'IUCN Red List' });
    expect(within(region).getByTestId('data-unavailable')).toHaveTextContent('GBIF');
    expect(screen.queryByTestId('endangered-species-key-figures')).not.toBeInTheDocument();
    expect(screen.queryByTestId('iucn-legend-table')).not.toBeInTheDocument();
    expect(screen.queryByTestId('species-groups-section')).not.toBeInTheDocument();
    expect(screen.getByTestId('line-stub')).toBeInTheDocument();
    expect(screen.getByTestId('map-stub')).toBeInTheDocument();
    const [jsonLd] = jsonLdBlocks(container);
    expect(jsonLd.textContent).not.toContain('Assessed species');
    expect(jsonLd.textContent).toContain('Living Planet Index');
  });

  it('should show the unavailable state only in the Living Planet Index block when OWID is down', () => {
    const { container } = render(
      <EndangeredSpeciesContent
        states={{ ...FRESH, livingPlanetIndex: unavailable('Our World in Data') }}
      />,
    );

    expect(screen.getAllByTestId('data-unavailable')).toHaveLength(1);
    const region = screen.getByRole('region', { name: 'Living Planet Index' });
    expect(within(region).getByTestId('data-unavailable')).toHaveTextContent('Our World in Data');
    expect(screen.queryByTestId('line-stub')).not.toBeInTheDocument();
    expect(screen.getByTestId('endangered-species-key-figures')).toBeInTheDocument();
    expect(screen.getByTestId('iucn-legend-table')).toBeInTheDocument();
    expect(screen.getByTestId('species-groups-section')).toBeInTheDocument();
    expect(screen.getByTestId('map-stub')).toBeInTheDocument();
    expect(jsonLdBlocks(container)[0].textContent).not.toContain(
      'World Wildlife Fund and Zoological Society of London',
    );
  });

  it('should show the unavailable state only in the map block when the World Bank is down', () => {
    const { container } = render(
      <EndangeredSpeciesContent
        states={{ ...FRESH, threatenedByCountry: unavailable('World Bank Open Data') }}
      />,
    );

    expect(screen.getAllByTestId('data-unavailable')).toHaveLength(1);
    const region = screen.getByRole('region', { name: 'Threatened species by country' });
    expect(within(region).getByTestId('data-unavailable')).toHaveTextContent(
      'World Bank Open Data',
    );
    expect(screen.queryByTestId('map-stub')).not.toBeInTheDocument();
    expect(h2Texts().slice(0, 4)).toEqual([
      'Key figures',
      'IUCN Red List categories',
      'Species groups',
      'Living Planet Index',
    ]);
    expect(screen.getByTestId('line-stub')).toBeInTheDocument();
    expect(jsonLdBlocks(container)[0].textContent).not.toContain('FishBase');
  });

  it('should render no JSON-LD and only unavailable states when every provider is down', () => {
    const { container } = render(
      <EndangeredSpeciesContent
        states={{
          redList: unavailable('GBIF'),
          livingPlanetIndex: unavailable('Our World in Data'),
          threatenedByCountry: unavailable('World Bank Open Data'),
        }}
      />,
    );

    expect(screen.getAllByTestId('data-unavailable')).toHaveLength(3);
    expect(jsonLdBlocks(container)).toHaveLength(0);
  });
});

describe('EndangeredSpeciesContent: stale notices and failed sections', () => {
  it('should show one GBIF notice, under the Key figures heading only', () => {
    render(
      <EndangeredSpeciesContent
        states={{ ...FRESH, redList: staleNotice('GBIF', RED_LIST_PAYLOAD) }}
      />,
    );

    const notices = screen.getAllByTestId('stale-data-notice');
    expect(notices).toHaveLength(1);
    expect(notices[0]).toHaveTextContent('GBIF is currently unreachable');
    const keyFigures = screen.getByRole('region', { name: 'Key figures' });
    expect(within(keyFigures).getByTestId('stale-data-notice')).toBe(notices[0]);
    const heading = screen.getByRole('heading', { name: 'Key figures' });
    const figure = screen.getByTestId('endangered-species-figure-assessed');
    expect(
      heading.compareDocumentPosition(notices[0]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      notices[0].compareDocumentPosition(figure) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('should show the Living Planet Index notice under its own heading only', () => {
    render(
      <EndangeredSpeciesContent
        states={{
          ...FRESH,
          livingPlanetIndex: staleNotice('Our World in Data', LIVING_PLANET_INDEX_PAYLOAD),
        }}
      />,
    );

    const notices = screen.getAllByTestId('stale-data-notice');
    expect(notices).toHaveLength(1);
    expect(
      within(screen.getByRole('region', { name: 'Living Planet Index' })).getByTestId(
        'stale-data-notice',
      ),
    ).toBeInTheDocument();
    expect(notices[0]).toHaveTextContent('Our World in Data');
  });

  it('should leave a failed section out entirely, heading included', () => {
    render(
      <EndangeredSpeciesContent
        states={{
          redList: { kind: 'failed' },
          livingPlanetIndex: { kind: 'failed' },
          threatenedByCountry: { kind: 'fresh', payload: THREATENED_BY_COUNTRY_PAYLOAD },
        }}
      />,
    );

    expect(h2Texts()).toEqual(['Threatened species by country']);
    expect(screen.queryByTestId('data-unavailable')).not.toBeInTheDocument();
  });

  it('should render nothing but the intro when every section failed', () => {
    const { container } = render(
      <EndangeredSpeciesContent
        states={{
          redList: { kind: 'failed' },
          livingPlanetIndex: { kind: 'failed' },
          threatenedByCountry: { kind: 'failed' },
        }}
      />,
    );

    expect(screen.queryAllByRole('heading')).toHaveLength(0);
    expect(jsonLdBlocks(container)).toHaveLength(0);
  });
});

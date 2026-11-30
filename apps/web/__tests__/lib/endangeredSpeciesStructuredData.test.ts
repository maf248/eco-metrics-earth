import { buildEndangeredSpeciesDatasetJsonLd } from '@/lib/endangeredSpeciesStructuredData';

import {
  LIVING_PLANET_INDEX_PAYLOAD,
  RED_LIST_PAYLOAD,
  THREATENED_BY_COUNTRY_PAYLOAD,
} from '../fixtures/endangeredSpecies';

const input = (sections: Parameters<typeof buildEndangeredSpeciesDatasetJsonLd>[0]['sections']) =>
  buildEndangeredSpeciesDatasetJsonLd({
    sections,
    pageUrl: 'https://eco-metrics.earth/endangered-species/',
    dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
  });

const sourceNames = (jsonLd: Record<string, unknown> | undefined): string[] =>
  (jsonLd?.isBasedOn as { name: string; publisher: { name: string } }[]).map(
    ({ publisher }) => publisher.name,
  );

describe('buildEndangeredSpeciesDatasetJsonLd', () => {
  it('should describe one Dataset with every origin of the three sections', () => {
    const jsonLd = input({
      redList: RED_LIST_PAYLOAD,
      livingPlanetIndex: LIVING_PLANET_INDEX_PAYLOAD,
      threatenedByCountry: THREATENED_BY_COUNTRY_PAYLOAD,
    });

    expect(jsonLd?.['@type']).toBe('Dataset');
    expect(jsonLd?.url).toBe('https://eco-metrics.earth/endangered-species/');
    expect(sourceNames(jsonLd)).toEqual([
      'GBIF',
      'International Union for Conservation of Nature (IUCN)',
      'Our World in Data',
      'World Wildlife Fund and Zoological Society of London',
      'World Bank Open Data',
      'International Union for Conservation of Nature (IUCN) and UNEP-WCMC',
      'FishBase',
    ]);
    expect(jsonLd?.temporalCoverage).toBe('1970/2026');
    expect(jsonLd?.license).toEqual([
      'https://creativecommons.org/licenses/by/4.0/',
      'https://creativecommons.org/licenses/by-sa/4.0/',
    ]);
    expect((jsonLd?.creator as { name: string }[]).map(({ name }) => name)).toEqual([
      'GBIF',
      'Our World in Data',
      'World Bank Open Data',
    ]);
  });

  it('should leave out the World Bank origins when that section is absent', () => {
    const jsonLd = input({
      redList: RED_LIST_PAYLOAD,
      livingPlanetIndex: LIVING_PLANET_INDEX_PAYLOAD,
    });

    expect(sourceNames(jsonLd)).toEqual([
      'GBIF',
      'International Union for Conservation of Nature (IUCN)',
      'Our World in Data',
      'World Wildlife Fund and Zoological Society of London',
    ]);
    expect(JSON.stringify(jsonLd)).not.toContain('FishBase');
  });

  it('should describe the World Bank section on its own with the year', () => {
    const jsonLd = input({ threatenedByCountry: THREATENED_BY_COUNTRY_PAYLOAD });

    expect(jsonLd?.temporalCoverage).toBe('2022/2022');
    expect(String(jsonLd?.description)).toContain('in 2022');
  });

  it('should give nothing when no section is shown', () => {
    expect(input({})).toBeUndefined();
  });
});

import { CATEGORY_DESCRIPTIONS, getCategoryMetadataTitle } from '@/lib/categoryMetadata';
import { SITE_DESCRIPTION } from '@/lib/socialMetadata';
import { ECO_CATEGORIES, type EcoCategory } from '@eco-metrics/shared';

const CATEGORIES: EcoCategory[] = Object.values(ECO_CATEGORIES);
const LIVE = [
  ECO_CATEGORIES.AIR_QUALITY,
  ECO_CATEGORIES.WATER_FOOTPRINT,
  ECO_CATEGORIES.CO2_EMISSIONS,
  ECO_CATEGORIES.GLOBAL_TEMPERATURE,
  ECO_CATEGORIES.ENERGY_SOURCES,
  ECO_CATEGORIES.WASTE_RECYCLING,
  ECO_CATEGORIES.OCEAN_HEALTH,
  ECO_CATEGORIES.DEFORESTATION,
  ECO_CATEGORIES.REFORESTATION,
  ECO_CATEGORIES.ENDANGERED_SPECIES,
  ECO_CATEGORIES.GLACIER_MELTING,
  ECO_CATEGORIES.PLASTIC_POLLUTION,
  ECO_CATEGORIES.WILDFIRES,
];
const PLACEHOLDERS = CATEGORIES.filter((slug) => !LIVE.some((live) => live === slug));

describe('CATEGORY_DESCRIPTIONS', () => {
  it.each(CATEGORIES)('should have a 110-160 character description for %s', (slug) => {
    const length = CATEGORY_DESCRIPTIONS[slug].length;
    expect(length).toBeGreaterThanOrEqual(110);
    expect(length).toBeLessThanOrEqual(160);
  });

  it('should have 13 distinct descriptions that differ from the site description', () => {
    const values = CATEGORIES.map((slug) => CATEGORY_DESCRIPTIONS[slug]);
    expect(CATEGORIES).toHaveLength(13);
    expect(new Set(values).size).toBe(13);
    expect(values).not.toContain(SITE_DESCRIPTION);
  });

  it('should have no placeholder left, every category describing live content', () => {
    expect(PLACEHOLDERS).toEqual([]);
  });

  it('should describe the live CO2 emissions content', () => {
    expect(CATEGORY_DESCRIPTIONS['co2-emissions']).toBe(
      'CO2 emissions by country since 1950: a world map and ranking of emissions per person, and yearly totals for every country. Data from Our World in Data.',
    );
    expect(CATEGORY_DESCRIPTIONS['co2-emissions']).not.toMatch(/coming/);
  });

  it('should describe the live global temperature content', () => {
    expect(CATEGORY_DESCRIPTIONS['global-temperature']).toBe(
      "Global temperature by country since 1940: how far each year's surface temperature is from the 1991–2020 average. Data from Our World in Data.",
    );
    expect(CATEGORY_DESCRIPTIONS['global-temperature']).not.toMatch(/coming/);
  });

  it('should describe the live energy sources content', () => {
    expect(CATEGORY_DESCRIPTIONS['energy-sources']).toBe(
      'Electricity mix by country since 2000: coal, gas, oil, nuclear, hydro, wind, solar and bioenergy, as a share and in TWh. Data from Our World in Data.',
    );
    expect(CATEGORY_DESCRIPTIONS['energy-sources']).not.toMatch(/coming/);
  });

  it('should describe the live waste and recycling content', () => {
    expect(CATEGORY_DESCRIPTIONS['waste-recycling']).toBe(
      'Municipal waste by country: how much each generates per person, how much is recycled, composted or dumped, and projections to 2050. Data from the World Bank.',
    );
    expect(CATEGORY_DESCRIPTIONS['waste-recycling']).not.toMatch(/coming/);
  });

  it('should describe the live ocean health content and name its providers', () => {
    const description = CATEGORY_DESCRIPTIONS['ocean-health'];

    expect(description).toBe(
      'Ocean health data: daily sea surface temperature and its record, ocean heat content, sea level and ocean pH. Data from Copernicus, NOAA and Our World in Data.',
    );
    expect(description).not.toMatch(/coming/);
    for (const term of ['sea surface temperature', 'ocean heat content', 'sea level', 'ocean pH']) {
      expect(description).toContain(term);
    }
    for (const provider of ['Copernicus', 'NOAA', 'Our World in Data']) {
      expect(description).toContain(provider);
    }
  });

  it('should describe the live deforestation content without calling tree cover loss deforestation', () => {
    const description = CATEGORY_DESCRIPTIONS.deforestation;

    expect(description).toBe(
      'Forest area by country since 1990, a map and ranking of forest change, and tree cover loss by cause. Data from FAO, Global Forest Watch and Our World in Data.',
    );
    expect(description).not.toMatch(/coming/);
    expect(description).not.toMatch(/deforestation/i);
    for (const term of [
      'Forest area',
      'tree cover loss',
      'FAO',
      'Global Forest Watch',
      'Our World in Data',
    ]) {
      expect(description).toContain(term);
    }
  });

  it('should describe the live wildfires content', () => {
    expect(CATEGORY_DESCRIPTIONS.wildfires).toBe(
      'Wildfires by country: land burned each year since 2012, the year so far, what burns and the CO2 released. Data from GWIS via Our World in Data.',
    );
  });

  it('should describe the live endangered species content', () => {
    const description = CATEGORY_DESCRIPTIONS['endangered-species'];

    expect(description).not.toMatch(/coming/);
    for (const term of [
      'IUCN Red List',
      'Living Planet Index',
      'threatened species by country',
      'GBIF',
      'Our World in Data',
      'World Bank',
    ]) {
      expect(description).toContain(term);
    }
  });

  it('should describe the live air quality content', () => {
    expect(CATEGORY_DESCRIPTIONS['air-quality']).toBe(
      'Air pollution by country since 1998: PM2.5 against the WHO guideline, years of life lost, who improved and where it comes from. Data from SatPM and AQLI.',
    );
  });

  it('should describe the live glacier melting content', () => {
    const description = CATEGORY_DESCRIPTIONS['glacier-melting'];

    expect(description).toBe(
      'Glacier melting data: global ice loss since 2000, losses by region, reference glaciers since 1970 and daily sea ice. Data from WGMS, GlaMBIE and NSIDC.',
    );
    expect(description).toHaveLength(151);
    expect(description).not.toMatch(/coming/);
    for (const term of [
      'ice loss',
      'region',
      'reference glaciers',
      'sea ice',
      'WGMS',
      'GlaMBIE',
      'NSIDC',
    ]) {
      expect(description).toContain(term);
    }
  });

  it('should describe the live plastic pollution content', () => {
    const description = CATEGORY_DESCRIPTIONS['plastic-pollution'];

    expect(description).toBe(
      'Plastic pollution data: use, waste fate, leakage into rivers and the ocean, pollution by country and the 2060 outlook. Data from OECD and Our World in Data.',
    );
    expect(description).toHaveLength(156);
    expect(description).not.toMatch(/coming/);
    for (const term of [
      'use',
      'waste',
      'leakage',
      'by country',
      '2060',
      'OECD',
      'Our World in Data',
    ]) {
      expect(description).toContain(term);
    }
  });

  it.each(CATEGORIES)('should not announce data as coming for %s', (slug) => {
    expect(CATEGORY_DESCRIPTIONS[slug]).not.toMatch(/coming soon|coming to eco-metrics earth/);
  });
});

describe('getCategoryMetadataTitle', () => {
  it.each([
    ['air-quality', 'Air Pollution by Country (PM2.5)'],
    ['water-footprint', 'Water Footprint of Food & Products'],
    ['co2-emissions', 'CO2 Emissions by Country'],
    ['global-temperature', 'Global Temperature Anomalies by Country'],
    ['energy-sources', 'Electricity Mix by Country'],
    ['waste-recycling', 'Waste Generation & Recycling by Country'],
    ['ocean-health', 'Ocean Temperature, Sea Level & pH Data'],
    ['deforestation', 'Forest Area & Tree Cover Loss by Country'],
    ['wildfires', 'Wildfire Area Burned by Country'],
    ['endangered-species', 'Endangered Species & IUCN Red List Data'],
    ['glacier-melting', 'Glacier Melting & Sea Ice Data'],
    ['plastic-pollution', 'Plastic Pollution & Ocean Plastic Data'],
  ] as const)('should return the keyword-bearing override for %s', (slug, title) => {
    expect(getCategoryMetadataTitle(slug)).toBe(title);
  });

  it.each(Object.values(ECO_CATEGORIES))(
    'should keep the full <title> of %s within 60 characters',
    (slug) => {
      expect(`${getCategoryMetadataTitle(slug)} | eco-metrics earth`.length).toBeLessThanOrEqual(
        60,
      );
    },
  );
});

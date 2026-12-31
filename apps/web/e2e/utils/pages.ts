import { type EcoCategory, ECO_CATEGORIES } from '@eco-metrics/shared';

/**
 * Category title mapping that mirrors the logic in
 * apps/web/src/lib/categoryTitle.ts.
 */
export const CATEGORY_TITLES: Record<EcoCategory, string> = {
  'air-quality': 'Air Quality',
  'co2-emissions': 'CO2 Emissions',
  deforestation: 'Deforestation',
  'endangered-species': 'Endangered Species',
  'glacier-melting': 'Glacier Melting',
  'global-temperature': 'Global Temperature',
  'ocean-health': 'Ocean Health',
  'plastic-pollution': 'Plastic Pollution',
  reforestation: 'Reforestation',
  'energy-sources': 'Energy Sources',
  'waste-recycling': 'Waste & Recycling',
  'water-footprint': 'Water Footprint',
  wildfires: 'Wildfires',
};

export const CATEGORY_SLUGS: EcoCategory[] = Object.values(ECO_CATEGORIES);

/** The categories with live data, in navigation order, mirroring `LIVE_CATEGORIES`. */
export const LIVE_CATEGORY_SLUGS: EcoCategory[] = [
  'waste-recycling',
  'air-quality',
  'endangered-species',
  'global-temperature',
  'deforestation',
  'wildfires',
  'ocean-health',
  'co2-emissions',
  'reforestation',
  'glacier-melting',
  'plastic-pollution',
  'energy-sources',
  'water-footprint',
];

export const homePage = {
  url: '/',
  title: 'eco-metrics earth | Climate, Energy & Environmental Data',
  description:
    'Explore open data on CO2, global temperature, energy, forests, oceans, air quality, endangered species, waste and water. Cited sources, free to use.',
};

export const waterFootprintPage = {
  title: 'Water Footprint of Food & Products',
  fullTitle: 'Water Footprint of Food & Products | eco-metrics earth',
  description:
    'Water footprint of food and products: how many liters of green, blue and grey water it takes to produce what we eat and use. Source-cited data.',
};

export const dataSourcesPage = {
  url: '/data-sources/',
  title: 'Data sources',
  fullTitle: 'Data sources | eco-metrics earth',
};

export const privacyPage = {
  url: '/privacy/',
  title: 'Privacy',
  fullTitle: 'Privacy | eco-metrics earth',
};

/** Per-category meta descriptions of the live data pages. */
export const CATEGORY_DESCRIPTION_SAMPLES = {
  'air-quality':
    'Air pollution by country since 1998: PM2.5 against the WHO guideline, years of life lost, who improved and where it comes from. Data from SatPM and AQLI.',
  reforestation:
    'Reforestation data: planted vs natural forest, forest expansion by country, restoration pledges and mangroves. Data from FAO, Our World in Data and GMW.',
  'co2-emissions':
    'CO2 emissions by country since 1950: a world map and ranking of emissions per person, and yearly totals for every country. Data from Our World in Data.',
  'global-temperature':
    "Global temperature by country since 1940: how far each year's surface temperature is from the 1991–2020 average. Data from Our World in Data.",
  deforestation:
    'Forest area by country since 1990, a map and ranking of forest change, and tree cover loss by cause. Data from FAO, Global Forest Watch and Our World in Data.',
  'endangered-species':
    'Endangered species: IUCN Red List counts by group, the Living Planet Index and threatened species by country. Data from GBIF, Our World in Data and World Bank.',
  wildfires:
    'Wildfires by country: land burned each year since 2012, the year so far, what burns and the CO2 released. Data from GWIS via Our World in Data.',
  'ocean-health':
    'Ocean health data: daily sea surface temperature and its record, ocean heat content, sea level and ocean pH. Data from Copernicus, NOAA and Our World in Data.',
  'glacier-melting':
    'Glacier melting data: global ice loss since 2000, losses by region, reference glaciers since 1970 and daily sea ice. Data from WGMS, GlaMBIE and NSIDC.',
  'plastic-pollution':
    'Plastic pollution data: use, waste fate, leakage into rivers and the ocean, pollution by country and the 2060 outlook. Data from OECD and Our World in Data.',
  'energy-sources':
    'Electricity mix by country since 2000: coal, gas, oil, nuclear, hydro, wind, solar and bioenergy, as a share and in TWh. Data from Our World in Data.',
  'waste-recycling':
    'Municipal waste by country: how much each generates per person, how much is recycled, composted or dumped, and projections to 2050. Data from the World Bank.',
} as const;

/**
 * Page `<title>` overrides of the live data categories, mirroring
 * `METADATA_TITLE_OVERRIDES` in apps/web/src/lib/categoryMetadata.ts.
 */
export const CATEGORY_METADATA_TITLES = {
  'air-quality': 'Air Pollution by Country (PM2.5)',
  'co2-emissions': 'CO2 Emissions by Country',
  deforestation: 'Forest Area & Tree Cover Loss by Country',
  wildfires: 'Wildfire Area Burned by Country',
  reforestation: 'Reforestation Data by Country',
  'endangered-species': 'Endangered Species & IUCN Red List Data',
  'global-temperature': 'Global Temperature Anomalies by Country',
  'ocean-health': 'Ocean Temperature, Sea Level & pH Data',
  'glacier-melting': 'Glacier Melting & Sea Ice Data',
  'plastic-pollution': 'Plastic Pollution & Ocean Plastic Data',
  'energy-sources': 'Electricity Mix by Country',
  'waste-recycling': 'Waste Generation & Recycling by Country',
  'water-footprint': waterFootprintPage.title,
} as const satisfies Partial<Record<EcoCategory, string>>;

function metadataTitle(slug: EcoCategory): string {
  const overrides: Partial<Record<EcoCategory, string>> = CATEGORY_METADATA_TITLES;
  return overrides[slug] ?? CATEGORY_TITLES[slug];
}

export function categoryPage(slug: EcoCategory) {
  const title = CATEGORY_TITLES[slug];
  return {
    url: `/${slug}/`,
    title: `${metadataTitle(slug)} | eco-metrics earth`,
    heading: title,
    // The icon wrapper div does not carry a data-testid in the current source.
    // Use a structural selector inside #main-content instead of a testid; the shadow class
    // tells the category icon apart from decorative SVGs in a page's content.
    iconSelector: `#main-content svg[aria-hidden="true"].drop-shadow-icon-lg`,
  };
}

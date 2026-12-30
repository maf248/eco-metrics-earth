import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';

/** The IUCN Red List checklist dataset on GBIF (its record is also the health probe). */
const GBIF_DATASET_KEY = '19491596-35ae-4a91-9a98-85cf505f1bd3';

interface FixtureRoute {
  file: string;
  contentType: string;
  /** The file is binary (a zip): it is served as bytes, never decoded as text. */
  binary?: boolean;
  /** Extra response headers, such as the `Last-Modified` the API reads from the FAOSTAT zip. */
  headers?: Readonly<Record<string, string>>;
}

/** What the FAOSTAT bulk server answered when the zip was captured (see `fixtures/faostat/README.md`). */
const FAOSTAT_ZIP_LAST_MODIFIED = 'Fri, 02 Oct 2026 08:15:20 GMT';

/**
 * The provider endpoints the API uses, mapped to committed fixtures (`file` is relative to
 * `e2e/fixtures/`). The query string is ignored. Our World in Data is served under `/grapher` and
 * `/v1`, Copernicus Climate Pulse under `/copernicus`, the NOAA Laboratory for Satellite
 * Altimetry under `/noaa-lsa`, the World Glacier Monitoring Service under `/wgms`, the NSIDC Sea Ice
 * Index under `/nsidc`, FAOSTAT under `/faostat` (a binary zip with a `Last-Modified` header), the
 * World Bank under `/world-bank` and GBIF under `/gbif` (its
 * species search is the one route that depends on the query, see `gbifSearchFixture`). Every file
 * keeps the real format, so the real parsers run in E2E.
 */
export const OWID_FIXTURE_ROUTES: Readonly<Record<string, FixtureRoute>> = {
  '/grapher/annual-co2-emissions-per-country.csv': {
    file: 'owid/annual-co2-emissions-per-country.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/co-emissions-per-capita.csv': {
    file: 'owid/co-emissions-per-capita.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/co-emissions-per-capita.metadata.json': {
    file: 'owid/co-emissions-per-capita.metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1119906.metadata.json': {
    file: 'owid/indicator-1119906-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1119914.metadata.json': {
    file: 'owid/indicator-1119914-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/annual-temperature-anomalies.csv': {
    file: 'owid/annual-temperature-anomalies.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/temperature-anomaly.csv': {
    file: 'owid/temperature-anomaly.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1325020.metadata.json': {
    file: 'owid/indicator-1325020-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1325256.metadata.json': {
    file: 'owid/indicator-1325256-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/electricity-production-by-source.csv': {
    file: 'owid/electricity-production-by-source.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1295503.metadata.json': {
    file: 'owid/indicator-1295503-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/sea-surface-temperature-anomaly.csv': {
    file: 'owid/sea-surface-temperature-anomaly.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/ocean-heat-content-upper.csv': {
    file: 'owid/ocean-heat-content-upper.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/ocean-heat-top-2000m.csv': {
    file: 'owid/ocean-heat-top-2000m.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/seawater-ph.csv': {
    file: 'owid/seawater-ph.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1357160.metadata.json': {
    file: 'owid/indicator-1357160-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1357159.metadata.json': {
    file: 'owid/indicator-1357159-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1357158.metadata.json': {
    file: 'owid/indicator-1357158-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1357137.metadata.json': {
    file: 'owid/indicator-1357137-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/outdoor-air-pollution-exposure.csv': {
    file: 'owid/outdoor-air-pollution-exposure.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/long-run-air-pollution.csv': {
    file: 'owid/long-run-air-pollution.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1229362.metadata.json': {
    file: 'owid/indicator-1229362-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1013701.metadata.json': {
    file: 'owid/indicator-1013701-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/plastic-pollution.csv': {
    file: 'owid/plastic-pollution.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/plastic-waste-vs-pollution.csv': {
    file: 'owid/plastic-waste-vs-pollution.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1134064.metadata.json': {
    file: 'owid/indicator-1134064-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1134067.metadata.json': {
    file: 'owid/indicator-1134067-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1134053.metadata.json': {
    file: 'owid/indicator-1134053-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/forest-area-km.csv': {
    file: 'owid/forest-area-km.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/forest-area-as-share-of-land-area.csv': {
    file: 'owid/forest-area-as-share-of-land-area.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/tree-cover-loss-by-dominant-driver.csv': {
    file: 'owid/tree-cover-loss-by-dominant-driver.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1129226.metadata.json': {
    file: 'owid/indicator-1129226-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1132530.metadata.json': {
    file: 'owid/indicator-1132530-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1104660.metadata.json': {
    file: 'owid/indicator-1104660-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/annual-forest-expansion.csv': {
    file: 'owid/annual-forest-expansion.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/annual-afforestation.csv': {
    file: 'owid/annual-afforestation.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/annual-deforestation.csv': {
    file: 'owid/annual-deforestation.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1129222.metadata.json': {
    file: 'owid/indicator-1129222-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1129224.metadata.json': {
    file: 'owid/indicator-1129224-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1129225.metadata.json': {
    file: 'owid/indicator-1129225-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/annual-area-burnt-by-wildfires.csv': {
    file: 'owid/annual-area-burnt-by-wildfires.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/annual-area-burnt-by-wildfires.metadata.json': {
    file: 'owid/annual-area-burnt-by-wildfires.metadata.json',
    contentType: 'application/json',
  },
  '/grapher/annual-burned-area-by-landcover.csv': {
    file: 'owid/annual-burned-area-by-landcover.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/annual-burned-area-by-landcover.metadata.json': {
    file: 'owid/annual-burned-area-by-landcover.metadata.json',
    contentType: 'application/json',
  },
  '/grapher/annual-carbon-dioxide-emissions.csv': {
    file: 'owid/annual-carbon-dioxide-emissions.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/annual-carbon-dioxide-emissions.metadata.json': {
    file: 'owid/annual-carbon-dioxide-emissions.metadata.json',
    contentType: 'application/json',
  },
  '/grapher/cumulative-area-burnt-by-wildfires-by-week.csv': {
    file: 'owid/cumulative-area-burnt-by-wildfires-by-week.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/cumulative-area-burnt-by-wildfires-by-week.metadata.json': {
    file: 'owid/cumulative-area-burnt-by-wildfires-by-week.metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1366730.metadata.json': {
    file: 'owid/indicator-1366730-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1366795.metadata.json': {
    file: 'owid/indicator-1366795-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1366799.metadata.json': {
    file: 'owid/indicator-1366799-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1366800.metadata.json': {
    file: 'owid/indicator-1366800-metadata.json',
    contentType: 'application/json',
  },
  '/v1/indicators/1366906.metadata.json': {
    file: 'owid/indicator-1366906-metadata.json',
    contentType: 'application/json',
  },
  '/grapher/share-of-the-total-land-area-burnt-by-wildfires-each-year.csv': {
    file: 'owid/share-of-the-total-land-area-burnt-by-wildfires-each-year.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/share-of-the-total-land-area-burnt-by-wildfires-each-year.metadata.json': {
    file: 'owid/share-of-the-total-land-area-burnt-by-wildfires-each-year.metadata.json',
    contentType: 'application/json',
  },
  '/faostat/Inputs_LandUse_E_All_Data_(Normalized).zip': {
    file: 'faostat/Inputs_LandUse_E_All_Data_(Normalized).zip',
    contentType: 'application/x-zip-compressed',
    binary: true,
    headers: { 'Last-Modified': FAOSTAT_ZIP_LAST_MODIFIED },
  },
  '/copernicus/era5_daily_series_sst_60S-60N_ocean.csv': {
    file: 'copernicus/era5_daily_series_sst_60S-60N_ocean.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/noaa-lsa/slr_sla_gbl_free_ref_90.csv': {
    file: 'noaa-lsa/slr_sla_gbl_free_ref_90.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/wgms/mb_ref.csv': {
    file: 'wgms/mb_ref.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/nsidc/north/daily/data/N_seaice_extent_daily_v4.0.csv': {
    file: 'nsidc/N_seaice_extent_daily_v4.0.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/nsidc/north/daily/data/N_seaice_extent_climatology_1981-2010_v4.0.csv': {
    file: 'nsidc/N_seaice_extent_climatology_1981-2010_v4.0.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/nsidc/south/daily/data/S_seaice_extent_daily_v4.0.csv': {
    file: 'nsidc/S_seaice_extent_daily_v4.0.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/nsidc/south/daily/data/S_seaice_extent_climatology_1981-2010_v4.0.csv': {
    file: 'nsidc/S_seaice_extent_climatology_1981-2010_v4.0.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/grapher/global-living-planet-index.csv': {
    file: 'owid/living-planet-index.csv',
    contentType: 'text/csv; charset=utf-8',
  },
  '/v1/indicators/1324884.metadata.json': {
    file: 'owid/indicator-1324884-metadata.json',
    contentType: 'application/json',
  },
  [`/gbif/dataset/${GBIF_DATASET_KEY}`]: {
    file: 'gbif/dataset.json',
    contentType: 'application/json',
  },
  '/world-bank/country/WLD': {
    file: 'world-bank/country-wld.json',
    contentType: 'application/json',
  },
  '/world-bank/country/all/indicator/EN.MAM.THRD.NO': {
    file: 'world-bank/mammals.json',
    contentType: 'application/json',
  },
  '/world-bank/country/all/indicator/EN.BIR.THRD.NO': {
    file: 'world-bank/birds.json',
    contentType: 'application/json',
  },
  '/world-bank/country/all/indicator/EN.FSH.THRD.NO': {
    file: 'world-bank/fish.json',
    contentType: 'application/json',
  },
  '/world-bank/country/all/indicator/EN.HPT.THRD.NO': {
    file: 'world-bank/plants.json',
    contentType: 'application/json',
  },
};

const GBIF_SEARCH_PATH = '/gbif/species/search';

/** The GBIF search files by the sorted, comma-joined `highertaxonKey` values (none = overall). */
const GBIF_SEARCH_FILES: Readonly<Record<string, string>> = {
  '': 'gbif/overall.json',
  '342421406': 'gbif/mammals.json',
  '342421683': 'gbif/birds.json',
  '342414348': 'gbif/amphibians.json',
  '342414319': 'gbif/reptiles.json',
  '342414159,342414232,342414438,342421497,342422531': 'gbif/fishes.json',
  '342427201': 'gbif/insects.json',
  '342431004': 'gbif/plants.json',
  '342429468': 'gbif/fungi.json',
};

/** The GBIF search fixture for a request: chosen by the sorted `highertaxonKey` values only. */
export function gbifSearchFixture(searchParams: URLSearchParams): string | undefined {
  const keys = searchParams.getAll('highertaxonKey').sort().join(',');
  return GBIF_SEARCH_FILES[keys];
}

function toGbifRoute(file: string | undefined): FixtureRoute | undefined {
  return file === undefined ? undefined : { file, contentType: 'application/json' };
}

/** Handles one request; exported so the routes can be unit-tested without a socket. */
export function respondWithFixture(
  url: string | undefined,
  fixturesDir: string,
): {
  status: number;
  contentType: string;
  body: string;
  /** The bytes of a binary route; `body` is empty then. */
  bytes?: Buffer;
  headers?: Readonly<Record<string, string>>;
} {
  const { pathname, searchParams } = new URL(url ?? '/', 'http://fixture.local');

  if (pathname === '/') {
    return { status: 200, contentType: 'text/plain', body: 'ok' };
  }

  const route: FixtureRoute | undefined =
    pathname === GBIF_SEARCH_PATH
      ? toGbifRoute(gbifSearchFixture(searchParams))
      : OWID_FIXTURE_ROUTES[pathname];
  if (!route) {
    return { status: 404, contentType: 'text/plain', body: 'not found' };
  }
  const path = join(fixturesDir, route.file);
  return {
    status: 200,
    contentType: route.contentType,
    body: route.binary ? '' : readFileSync(path, 'utf8'),
    ...(route.binary && { bytes: readFileSync(path) }),
    ...(route.headers && { headers: route.headers }),
  };
}

/** Starts the fixture server; rejects when the port is taken so a clash fails fast. */
export function startOwidFixtureServer(port: number, fixturesDir: string): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = createServer((request, response) => {
      const { status, contentType, body, bytes, headers } = respondWithFixture(
        request.url,
        fixturesDir,
      );
      response.writeHead(status, { 'Content-Type': contentType, ...headers });
      response.end(bytes ?? body);
    });
    server.once('error', reject);
    server.listen(port, () => {
      server.off('error', reject);
      resolve(server);
    });
  });
}

/**
 * @jest-environment node
 */

import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';

import {
  OWID_FIXTURE_ROUTES,
  respondWithFixture,
  startOwidFixtureServer,
} from '../../e2e/utils/owid-fixture-server';

const FIXTURES_DIR = join(__dirname, '../../e2e/fixtures');
const respond = (url: string | undefined) => respondWithFixture(url, FIXTURES_DIR);

describe('respondWithFixture', () => {
  it('should answer the root path as ready', () => {
    expect(respond('/')).toEqual({ status: 200, contentType: 'text/plain', body: 'ok' });
  });

  it('should serve both chart CSVs in the real format regardless of the query string', () => {
    const total = respond(
      '/grapher/annual-co2-emissions-per-country.csv?v=1&csvType=filtered&country=ARG',
    );
    const perCapita = respond('/grapher/co-emissions-per-capita.csv');

    expect(total.status).toBe(200);
    expect(total.contentType).toContain('text/csv');
    expect(total.body.split('\n')[0]).toBe('entity,code,year,emissions_total');
    expect(perCapita.body.split('\n')[0]).toBe('entity,code,year,emissions_total_per_capita');
  });

  it('should cover World, Argentina, Kosovo and an entity with null years', () => {
    const { body } = respond('/grapher/annual-co2-emissions-per-country.csv');

    expect(body).toContain(',OWID_WRL,1950,');
    expect(body).toContain(',ARG,2024,');
    expect(body).toContain(',OWID_KOS,');
    expect(body).toContain(',ATA,1987,');
    expect(body).not.toContain(',ATA,1950,');
  });

  it('should include a per-capita value that rounds to zero', () => {
    const { body } = respond('/grapher/co-emissions-per-capita.csv');

    expect(body).toContain('OWID_KOS,1994,0');
  });

  it('should serve the health probe metadata and the indicator metadata as JSON', () => {
    const urls = [
      '/grapher/co-emissions-per-capita.metadata.json',
      '/v1/indicators/1119906.metadata.json',
      '/v1/indicators/1119914.metadata.json',
    ];

    for (const url of urls) {
      const response = respond(url);
      expect(response.status).toBe(200);
      expect(() => JSON.parse(response.body)).not.toThrow();
    }
  });

  it('should serve the temperature chart CSV with World, countries, a null year and negatives', () => {
    const { status, contentType, body } = respond(
      '/grapher/annual-temperature-anomalies.csv?v=1&csvType=filtered&tab=chart',
    );

    expect(status).toBe(200);
    expect(contentType).toContain('text/csv');
    expect(body.split('\n')[0]).toBe('entity,code,year,temperature_anomaly');
    for (const code of ['OWID_WRL', 'ARG', 'USA', 'OWID_KOS']) {
      expect(body).toContain(`,${code},1940,`);
      expect(body).toContain(`,${code},2025,`);
    }
    expect(body).toContain('Argentina,ARG,1960,\n');
    expect(body).toMatch(/OWID_WRL,1940,-/);
  });

  it('should serve the temperature indicator metadata with its short description', () => {
    const { status, body } = respond('/v1/indicators/1325256.metadata.json');

    expect(status).toBe(200);
    const metadata = JSON.parse(body) as Record<string, string>;
    expect(metadata.descriptionShort).toContain('1991-2020');
    expect(metadata.datasetName).toBeTruthy();
    expect(metadata.datasetVersion).toBe('2026-10-12');
    expect(metadata.updatedAt).toBeTruthy();
  });

  it('should serve the HadCRUT5 chart CSV: World with bounds from 1850, a blank bound, hemispheres', () => {
    const { status, contentType, body } = respond(
      '/grapher/temperature-anomaly.csv?v=1&csvType=filtered&tab=chart&country=OWID_WRL',
    );

    expect(status).toBe(200);
    expect(contentType).toContain('text/csv');
    expect(body.split('\n')[0]).toBe(
      'entity,code,year,near_surface_temperature_anomaly,near_surface_temperature_anomaly_lower,near_surface_temperature_anomaly_upper',
    );
    expect(body).toContain('World,OWID_WRL,1850,');
    expect(body).toContain('World,OWID_WRL,2025,');
    expect(body).not.toContain('OWID_WRL,2026,');
    expect(body).toMatch(/World,OWID_WRL,1900,[\d.-]+,,[\d.-]+\n/);
    expect(body).toContain('OWID_NH,');
    expect(body).toContain('OWID_SH,');
  });

  it('should serve the pre-industrial indicator metadata with its baseline description', () => {
    const { status, body } = respond('/v1/indicators/1325020.metadata.json');

    expect(status).toBe(200);
    const metadata = JSON.parse(body) as Record<string, string>;
    expect(metadata.descriptionShort).toContain('1861-1890');
    expect(metadata.datasetName).toBe('Climate Change Impacts - Annual');
    expect(metadata.updatedAt).toBeTruthy();
  });

  it('should serve the electricity chart CSV: World and countries, blanks, a zeros-only latest row', () => {
    const { status, contentType, body } = respond(
      '/grapher/electricity-production-by-source.csv?v=1&csvType=filtered&time=2000..2026',
    );

    expect(status).toBe(200);
    expect(contentType).toContain('text/csv');
    expect(body.split('\n')[0]).toBe(
      'entity,code,year,coal_generation__twh,gas_generation__twh,nuclear_generation__twh,hydro_generation__twh,solar_generation__twh,oil_generation__twh,wind_generation__twh,bioenergy_generation__twh,other_renewables_excluding_bioenergy_generation__twh',
    );
    for (const code of ['OWID_WRL', 'ARG', 'ESP', 'BIH', 'DZA']) {
      expect(body).toContain(`,${code},2000,`);
    }
    expect(body).toContain('Algeria,DZA,2025,,,0,,,,,,\n');
    expect(body).toMatch(/Bosnia and Herzegovina,BIH,2000,[\d.]+,,/);
    expect(body).not.toMatch(/,(19\d\d),/);
  });

  it('should serve the electricity indicator metadata with the dataset identity', () => {
    const { status, contentType, body } = respond('/v1/indicators/1295503.metadata.json');

    expect(status).toBe(200);
    expect(contentType).toBe('application/json');
    const metadata = JSON.parse(body) as Record<string, string>;
    expect(metadata.datasetName).toBe('Electricity mix');
    expect(metadata.datasetVersion).toBe('2026-06-30');
    expect(metadata.updatedAt).toBeTruthy();
  });

  it('should serve the ocean health OWID charts in the real format', () => {
    const anomaly = respond('/grapher/sea-surface-temperature-anomaly.csv?tab=chart');
    const heat = respond('/grapher/ocean-heat-content-upper.csv');
    const deep = respond('/grapher/ocean-heat-top-2000m.csv');
    const ph = respond('/grapher/seawater-ph.csv');

    expect(anomaly.body.split('\n')[0]).toBe(
      'entity,code,year,sea_temperature_anomaly_annual,sea_temperature_anomaly_low_annual,sea_temperature_anomaly_high_annual',
    );
    for (const code of ['OWID_WRL', 'OWID_NH', 'OWID_SH']) {
      expect(anomaly.body).toContain(`,${code},2025,`);
    }
    expect(anomaly.body).not.toContain(',2026,');
    expect(heat.body.split('\n')[0]).toContain('ocean_heat_content_csiro_700m');
    expect(deep.body.split('\n')[0]).toContain('ocean_heat_content_noaa_2000m');
    expect(ph.body.split('\n')[0]).toBe('entity,day,ocean_ph_yearly_average,ocean_ph');
  });

  it('should serve the ocean health indicator metadata with the dataset identity', () => {
    for (const id of [1357160, 1357159, 1357158, 1357137]) {
      const { status, body } = respond(`/v1/indicators/${id}.metadata.json`);

      expect(status).toBe(200);
      const metadata = JSON.parse(body) as Record<string, unknown>;
      expect(metadata.datasetName).toBeTruthy();
      expect(metadata.updatedAt).toBeTruthy();
    }
  });

  it('should serve the air quality charts in the real format, with World and the edge entities', () => {
    const pm25 = respond(
      '/grapher/outdoor-air-pollution-exposure.csv?v=1&csvType=filtered&tab=chart',
    );
    const emissions = respond('/grapher/long-run-air-pollution.csv?tab=chart');

    expect(pm25.body.split('\n')[0]).toBe('entity,code,year,population_weighted_pm25');
    expect(emissions.body.split('\n')[0]).toContain('emissions__pollutant_so2__sector_all_sectors');
    expect(pm25.body).toContain('World,OWID_WRL,2024,29.901594');
    for (const code of ['OWID_AFR', 'OWID_EU27', 'ISL', 'REU']) {
      expect(pm25.body).toContain(`,${code},2024,`);
    }
    expect(emissions.body).toContain(',OWID_EU27,2022,');
  });

  it('should serve the air quality indicator metadata with the dataset identity', () => {
    for (const id of [1229362, 1013701]) {
      const { status, body } = respond(`/v1/indicators/${id}.metadata.json`);

      expect(status).toBe(200);
      const metadata = JSON.parse(body) as Record<string, unknown>;
      expect(metadata.datasetName).toBeTruthy();
      expect(metadata.updatedAt).toBeTruthy();
    }
  });

  it('should serve the deforestation charts in the real format, with World and the edge entities', () => {
    const area = respond('/grapher/forest-area-km.csv?v=1&csvType=filtered&tab=chart');
    const share = respond('/grapher/forest-area-as-share-of-land-area.csv?tab=chart');
    const loss = respond('/grapher/tree-cover-loss-by-dominant-driver.csv?tab=chart');

    expect(area.body.split('\n')[0]).toBe('entity,code,year,_1a_forestarea');
    expect(share.body.split('\n')[0]).toBe('entity,code,year,forest_share');
    expect(loss.body.split('\n')[0]).toContain('tree_cover_loss_ha__category_wildfire');
    expect(area.body).toContain('World,OWID_WRL,1990,4343532500');
    expect(area.body).toContain('World,OWID_WRL,2025,4140214500');
    expect(area.body).toContain('Nauru,NRU,1990,0\n');
    for (const code of ['BRA', 'CHN', 'RUS', 'ARG', 'SDN', 'SSD', 'URY', 'IRL', 'LUX']) {
      expect(area.body).toContain(`,${code},1990,`);
    }
    expect(loss.body).toContain(',OWID_WRL,2024,');
  });

  it('should serve the deforestation indicator metadata with the dataset identity', () => {
    for (const id of [1129226, 1132530, 1104660]) {
      const { status, body } = respond(`/v1/indicators/${id}.metadata.json`);

      expect(status).toBe(200);
      const metadata = JSON.parse(body) as Record<string, unknown>;
      expect(metadata.datasetName).toBeTruthy();
      expect(metadata.updatedAt).toBeTruthy();
    }
  });

  it('should serve the Copernicus file with its comment header, three full years and a partial one', () => {
    const { status, contentType, body } = respond(
      '/copernicus/era5_daily_series_sst_60S-60N_ocean.csv',
    );

    expect(status).toBe(200);
    expect(contentType).toContain('text/csv');
    expect(body).toContain('# Units: deg. C');
    expect(body).toContain('date,sst,clim_91-20,ano_91-20,status\n2022-01-01,');
    expect(body).toContain('\n2024-02-29,');
    expect(body).toContain('\n2025-06-30,');
    expect(body).not.toContain('\n2025-07-01,');
  });

  it('should serve the WGMS reference glacier file and the NSIDC daily and climatology files', () => {
    const wgms = respond('/wgms/mb_ref.csv');
    const north = respond('/nsidc/north/daily/data/N_seaice_extent_daily_v4.0.csv');
    const southClimatology = respond(
      '/nsidc/south/daily/data/S_seaice_extent_climatology_1981-2010_v4.0.csv',
    );

    for (const response of [wgms, north, southClimatology]) {
      expect(response.status).toBe(200);
      expect(response.contentType).toContain('text/csv');
    }
    expect(wgms.body.length).toBeGreaterThan(100);
    expect(north.body).toMatch(/2012,\s+09,\s+16/);
    expect(southClimatology.body.split('\n').length).toBeGreaterThan(300);
  });

  it('should serve the NOAA file with the trend line and values for the five missions', () => {
    const { status, body } = respond('/noaa-lsa/slr_sla_gbl_free_ref_90.csv');

    expect(status).toBe(200);
    expect(body).toContain('#trend = 3.11 mm/year');
    const rows = body.split('\n').filter((line) => /^\d{4}\./.test(line));
    expect(rows.length).toBeGreaterThan(200);
    const filled = [1, 2, 3, 4, 5].filter((column) =>
      rows.some((row) => row.split(',')[column].trim() !== ''),
    );
    expect(filled).toEqual([1, 2, 3, 4, 5]);
  });

  it('should serve the GBIF dataset record and the overall search for a query without taxon keys', () => {
    const dataset = respond('/gbif/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3');
    const overall = respond(
      '/gbif/species/search?datasetKey=19491596-35ae-4a91-9a98-85cf505f1bd3&rank=SPECIES&limit=0&facet=threat',
    );

    expect(dataset.status).toBe(200);
    expect(JSON.parse(dataset.body)).toMatchObject({ doi: '10.15468/0qnb58' });
    expect(overall.contentType).toBe('application/json');
    expect(JSON.parse(overall.body)).toMatchObject({ count: 175909 });
  });

  it('should choose the GBIF search file by the sorted highertaxonKey values', () => {
    const base = '/gbif/species/search?rank=SPECIES&limit=0&facet=threat';
    const mammals = respond(`${base}&highertaxonKey=342421406`);
    const fishes = respond(
      `${base}&highertaxonKey=342422531&highertaxonKey=342414438&highertaxonKey=342421497&highertaxonKey=342414232&highertaxonKey=342414159`,
    );
    const fishesInAnotherOrder = respond(
      `${base}&highertaxonKey=342414159&highertaxonKey=342414232&highertaxonKey=342414438&highertaxonKey=342421497&highertaxonKey=342422531`,
    );

    expect(JSON.parse(mammals.body)).toMatchObject({ count: 6054 });
    expect(JSON.parse(fishes.body)).toMatchObject({ count: 29371 });
    expect(fishesInAnotherOrder.body).toBe(fishes.body);
  });

  it('should answer 404 for a GBIF search with an unknown set of taxon keys', () => {
    expect(respond('/gbif/species/search?highertaxonKey=1').status).toBe(404);
    expect(respond('/gbif/species/search?highertaxonKey=342421406&highertaxonKey=1').status).toBe(
      404,
    );
  });

  it('should serve the four World Bank indicator files, trimmed, with aggregates and a missing value', () => {
    const files = {
      'EN.MAM.THRD.NO': 'mammals',
      'EN.BIR.THRD.NO': 'birds',
      'EN.FSH.THRD.NO': 'fish',
      'EN.HPT.THRD.NO': 'plants',
    };

    for (const id of Object.keys(files)) {
      const { status, body } = respond(
        `/world-bank/country/all/indicator/${id}?format=json&per_page=500&date=2022`,
      );
      const [meta, rows] = JSON.parse(body) as [
        { lastupdated: string },
        { countryiso3code: string; date: string; value: number | null }[],
      ];

      expect(status).toBe(200);
      expect(meta.lastupdated).toBe('2026-11-11');
      expect(rows.length).toBeLessThan(60);
      expect(rows.every((row) => row.date === '2022')).toBe(true);
      expect(rows.map((row) => row.countryiso3code)).toEqual(
        expect.arrayContaining(['USA', 'BRA', 'WLD', 'EUU', 'XKX']),
      );
    }
    const fish = JSON.parse(respond('/world-bank/country/all/indicator/EN.FSH.THRD.NO').body) as [
      unknown,
      { countryiso3code: string; value: number | null }[],
    ];
    expect(fish[1].find((row) => row.countryiso3code === 'TUV')?.value).toBeNull();
  });

  it('should serve the World Bank health probe record', () => {
    const { status, body } = respond('/world-bank/country/WLD?format=json');

    expect(status).toBe(200);
    expect(JSON.parse(body)).toBeInstanceOf(Array);
  });

  it('should serve the Living Planet Index CSV with six entities and codeless regions', () => {
    const { status, contentType, body } = respond(
      '/grapher/global-living-planet-index.csv?v=1&csvType=filtered&country=World~Africa',
    );

    expect(status).toBe(200);
    expect(contentType).toContain('text/csv');
    expect(body.split('\n')[0]).toBe('entity,code,year,lpi_final,ci_high,ci_low');
    for (const name of [
      'World',
      'Africa',
      'Asia and Pacific',
      'Europe and Central Asia',
      'Latin America and the Caribbean',
      'North America',
    ]) {
      expect(body).toContain(`${name},`);
    }
    expect(body).toContain('Asia and Pacific,,1970,');
  });

  it('should serve the Living Planet Index indicator metadata with its origin', () => {
    const { status, body } = respond('/v1/indicators/1324884.metadata.json');

    expect(status).toBe(200);
    const metadata = JSON.parse(body) as Record<string, unknown>;
    expect(metadata.updatedAt).toBeTruthy();
    expect(metadata.origins).toBeTruthy();
  });

  it('should answer 404 for anything else', () => {
    expect(respond('/grapher/unknown.csv').status).toBe(404);
  });

  it('should treat a missing url as the root path', () => {
    expect(respond(undefined).status).toBe(200);
  });

  it('should list only existing fixture files', () => {
    for (const url of Object.keys(OWID_FIXTURE_ROUTES)) {
      expect(respond(url).status).toBe(200);
    }
  });
});

describe('reforestation routes', () => {
  it.each([
    ['annual-forest-expansion', '_1d_expansion'],
    ['annual-afforestation', '_1d_afforestation'],
    ['annual-deforestation', '_1d_deforestation'],
  ])('should serve the FRA chart %s with no World row', (slug, column) => {
    const { status, body } = respond(`/grapher/${slug}.csv?tab=chart`);

    expect(status).toBe(200);
    expect(body.split('\n')[0]).toBe(`entity,code,year,${column}`);
    expect(body).not.toContain('OWID_WRL');
    expect(body).toContain(',BRA,2020,');
  });

  it.each([1129222, 1129224, 1129225])('should serve the metadata of indicator %s', (id) => {
    const { status, body } = respond(`/v1/indicators/${id}.metadata.json`);

    expect(status).toBe(200);
    expect((JSON.parse(body) as { unit: string }).unit).toBe('hectares per year');
  });

  it('should serve the FAOSTAT zip as bytes with its Last-Modified header', () => {
    const response = respond('/faostat/Inputs_LandUse_E_All_Data_(Normalized).zip');

    expect(response.status).toBe(200);
    expect(response.contentType).toBe('application/x-zip-compressed');
    expect(response.headers).toEqual({ 'Last-Modified': 'Fri, 02 Oct 2026 08:15:20 GMT' });
    expect(response.bytes?.subarray(0, 2).toString('latin1')).toBe('PK');
    expect(response.body).toBe('');
  });

  it('should not serve a Global Mangrove Watch route, because the data is bundled', () => {
    expect(respond('/gmw/anything').status).toBe(404);
  });
});

describe('startOwidFixtureServer', () => {
  let server: Server | undefined;

  afterEach(async () => {
    await new Promise<void>((resolve) => {
      if (server?.listening) {
        server.close(() => resolve());
      } else {
        resolve();
      }
    });
    server = undefined;
  });

  it('should serve fixtures over HTTP', async () => {
    server = await startOwidFixtureServer(0, FIXTURES_DIR);
    const { port } = server.address() as AddressInfo;

    const response = await fetch(`http://localhost:${port}/grapher/co-emissions-per-capita.csv`);

    expect(response.status).toBe(200);
    expect(await response.text()).toContain('emissions_total_per_capita');
  });

  it('should answer a HEAD request with the status and no body', async () => {
    server = await startOwidFixtureServer(0, FIXTURES_DIR);
    const { port } = server.address() as AddressInfo;

    const response = await fetch(
      `http://localhost:${port}/copernicus/era5_daily_series_sst_60S-60N_ocean.csv`,
      { method: 'HEAD' },
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });

  it('should serve the FAOSTAT zip over HTTP, and HEAD with the same headers', async () => {
    server = await startOwidFixtureServer(0, FIXTURES_DIR);
    const { port } = server.address() as AddressInfo;
    const url = `http://localhost:${port}/faostat/Inputs_LandUse_E_All_Data_(Normalized).zip`;

    const head = await fetch(url, { method: 'HEAD' });
    const get = await fetch(url);

    expect(head.headers.get('last-modified')).toBe('Fri, 02 Oct 2026 08:15:20 GMT');
    expect(get.headers.get('last-modified')).toBe('Fri, 02 Oct 2026 08:15:20 GMT');
    expect(head.headers.get('content-length')).toBe(get.headers.get('content-length'));
    expect(new Uint8Array(await get.arrayBuffer()).subarray(0, 2)).toEqual(
      new Uint8Array([0x50, 0x4b]),
    );
  });

  it('should reject when the port is already taken', async () => {
    server = await startOwidFixtureServer(0, FIXTURES_DIR);
    const { port } = server.address() as AddressInfo;

    await expect(startOwidFixtureServer(port, FIXTURES_DIR)).rejects.toThrow(/EADDRINUSE/);
  });
});

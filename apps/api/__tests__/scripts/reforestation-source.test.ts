import {
  generate,
  probe,
  readApiKey,
  runQuery,
  scrub,
} from '../../../../scripts/lib/reforestation-reader.mjs';
import {
  EXPECTED_NET_GAIN_COUNTRIES,
  MIN_BASELINE_HA,
  REFORESTATION_SOURCE,
  buildQueryUrl,
} from '../../../../scripts/lib/reforestation-source.mjs';
import {
  buildTreeCoverChangeDataset,
  countNetGainCountries,
} from '../../../../scripts/lib/reforestation-transform.mjs';

/*
 * The rows below are built by hand: they have the columns of the dataset (checked against its public
 * field list) and totals shaped like the published ones. The real answer needs a key, so no fixture
 * of it is committed; the generator is run once by the user.
 */

const KEY = 'test-key-0123456789-abcdef-0123456789';

type Row = Record<string, unknown>;

function row(code: string, name: string, extent: number, gain: number, loss: number): Row {
  return {
    gid_0: code,
    name_0: name,
    gid_1: null,
    extent_00: extent,
    gain,
    loss,
    net: gain - loss,
  };
}

const CROSSWALK = new Map<string, string>();

/** 42 small gainers, a big gainer (the 43rd net-gain country) and a big loser: 130.9 Mha gained, 101.14 Mha lost net. */
function rows(): Row[] {
  const list: Row[] = [];
  for (let index = 0; index < 42; index += 1) {
    const code = `G${String.fromCharCode(65 + (index % 26))}${String.fromCharCode(65 + Math.floor(index / 26))}`;
    CROSSWALK.set(code, 'XX');
    list.push(row(code, `Gainer ${String(index).padStart(2, '0')}`, 1_000_000, 100_000, 20_000));
  }
  CROSSWALK.set('BIG', 'BG');
  CROSSWALK.set('LOS', 'LS');
  // 42 x 100,000 gain = 4.2 Mha; the rest of the 130.9 Mha gain is in the two big countries.
  list.push(row('BIG', 'Big gainer', 400_000_000, 99_400_000, 10_000_000));
  list.push(row('LOS', 'Big loser', 900_000_000, 27_300_000, 221_200_000));
  return list;
}

function build(input: Row[] = rows()) {
  return buildTreeCoverChangeDataset({
    rows: input,
    crosswalk: CROSSWALK,
    retrieved: '2026-12-06',
  });
}

describe('the Potapov source identity', () => {
  it('should name the dataset, version, license, citation and credit', () => {
    expect(REFORESTATION_SOURCE).toMatchObject({
      dataset: 'umd_adm0_net_tree_cover_change_from_height',
      version: 'v202503',
      license: { name: 'CC BY 4.0' },
      unit: 'hectares',
      credit: 'Accessed through Global Nature Watch',
    });
    expect(REFORESTATION_SOURCE.citation).toContain(REFORESTATION_SOURCE.doiUrl);
    expect(buildQueryUrl('SELECT 1')).toBe(
      'https://data-api.globalforestwatch.org/dataset/umd_adm0_net_tree_cover_change_from_height/v202503/query/json?sql=SELECT%201',
    );
  });

  it('should count net-gain countries from the dataset with a 100,000 ha baseline', () => {
    expect(MIN_BASELINE_HA).toBe(100000);
    expect(EXPECTED_NET_GAIN_COUNTRIES).toBe(43);
  });
});

describe('countNetGainCountries', () => {
  it('should not count a country under the baseline, whatever its gain', () => {
    expect(countNetGainCountries([{ extent2000: 90_000, net: 4_500 }])).toBe(0);
  });

  it('should count a country at the baseline with any positive net change, and no other', () => {
    expect(countNetGainCountries([{ extent2000: 100_000, net: 1 }])).toBe(1);
    expect(countNetGainCountries([{ extent2000: 200_000, net: 0 }])).toBe(0);
    expect(countNetGainCountries([{ extent2000: 200_000, net: -1 }])).toBe(0);
  });
});

describe('buildTreeCoverChangeDataset', () => {
  it('should build the dataset with the recorded totals and count', () => {
    const { dataset, dropped } = build();

    expect(dataset.netGainCountries).toBe(43);
    expect(dataset.globalGain).toBe(130_900_000);
    expect(dataset.globalNet).toBe(-101_140_000);
    expect(
      Math.abs(dataset.globalNet - (dataset.globalGain - dataset.globalLoss)),
    ).toBeLessThanOrEqual(1);
    expect(dataset).toMatchObject({
      dataset: { name: 'umd_adm0_net_tree_cover_change_from_height', version: 'v202503' },
      retrieved: '2026-12-06',
      startYear: 2000,
      endYear: 2020,
    });
    expect(dropped).toEqual([]);
    expect(dataset.countries.map(({ name }) => name)).toEqual(
      [...dataset.countries.map(({ name }) => name)].sort((a, b) => a.localeCompare(b)),
    );
  });

  it('should give the same output twice', () => {
    expect(build()).toEqual(build());
  });

  it('should sum the subnational rows of a country with no row of its own', () => {
    const input = rows().filter((entry) => entry.gid_0 !== 'BIG');
    for (const share of [60_100_000, 40_000_000]) {
      input.push({
        gid_0: 'BIG',
        name_0: 'Big gainer',
        gid_1: 'BIG.1',
        extent_00: 200_000_000,
        gain: share,
        loss: 5_000_000,
        net: share - 5_000_000,
      });
    }

    expect(build(input).dataset.countries.find(({ code }) => code === 'BIG')).toMatchObject({
      extent2000: 400_000_000,
      gain: 100_100_000,
      loss: 10_000_000,
    });
  });

  it('should leave a code outside the allowlist out of the countries but keep it in the totals', () => {
    const input = rows();
    CROSSWALK.delete('LOS');
    try {
      const { dataset, dropped } = build(input);

      expect(dropped).toEqual(['LOS']);
      expect(dataset.countries.some(({ code }) => code === 'LOS')).toBe(false);
      expect(dataset.globalNet).toBe(-101_140_000);
    } finally {
      CROSSWALK.set('LOS', 'LS');
    }
  });

  it('should throw when net is 10% away from gain minus loss', () => {
    const input = rows();
    input[0].net = (input[0].net as number) * 1.1;

    expect(() => build(input)).toThrow(/is not gain minus loss/);
  });

  it('should throw for a country with no code or name', () => {
    const input = rows();
    input[1].gid_0 = '';

    expect(() => build(input)).toThrow(/no country code or name/);
  });

  it('should throw for a number that is not finite', () => {
    const input = rows();
    input[2].gain = 'n/a';

    expect(() => build(input)).toThrow(/not a finite number/);
  });

  it('should throw when the global gain is off', () => {
    const input = rows();
    input[input.length - 2].gain = 120_000_000;
    input[input.length - 2].net = 110_000_000;

    expect(() => build(input)).toThrow(/global gain/);
  });

  it('should throw when the global net is not below -100 Mha', () => {
    const input = rows();
    const loser = input[input.length - 1];
    loser.loss = 100_000_000;
    loser.net = (loser.gain as number) - 100_000_000;

    expect(() => build(input)).toThrow(/global net change/);
  });

  it('should throw naming the count when it is 42', () => {
    const input = rows();
    input[0].extent_00 = 90_000;

    expect(() => build(input)).toThrow(/42 countries have a net gain/);
  });

  it('should throw for two rows of the same country', () => {
    expect(() => build([...rows(), row('BIG', 'Big gainer', 1, 1, 0)])).toThrow(/2 country rows/);
  });

  it('should throw for an empty query and a bad retrieval date', () => {
    expect(() => build([])).toThrow(/no rows/);
    expect(() =>
      buildTreeCoverChangeDataset({ rows: rows(), crosswalk: CROSSWALK, retrieved: 'today' }),
    ).toThrow(/YYYY-MM-DD/);
  });
});

describe('the reader', () => {
  const ok = (data: unknown): Response => Response.json({ data, status: 'success' });

  it('should send the key only in a header and never in the URL', async () => {
    const fetchFn = jest.fn((_url: string, _init?: { headers?: Record<string, string> }) =>
      Promise.resolve(ok(rows())),
    );

    const { dataset } = await generate({
      apiKey: KEY,
      retrieved: '2026-12-06',
      crosswalk: CROSSWALK,
      fetchFn,
    });

    expect(fetchFn.mock.calls[0][0]).not.toContain(KEY);
    expect(fetchFn.mock.calls[0][1]?.headers?.['x-api-key']).toBe(KEY);
    expect(JSON.stringify(dataset)).not.toContain(KEY);
  });

  it('should fail without the key and say where to get one', () => {
    expect(() => readApiKey({})).toThrow(/free key/);
    expect(() => readApiKey({ GFW_API_KEY: '  ' })).toThrow(/GFW_API_KEY is not set/);
    expect(readApiKey({ GFW_API_KEY: ` ${KEY}\n` })).toBe(KEY);
  });

  it('should never put the key in an error', async () => {
    const forbidden = jest.fn(() => Promise.resolve(new Response('', { status: 403 })));
    const broken = jest.fn(() => Promise.reject(new Error(`socket closed for ${KEY}`)));

    await expect(runQuery('SELECT 1', { apiKey: KEY, fetchFn: forbidden })).rejects.toThrow(
      /HTTP 403/,
    );
    const failure = runQuery('SELECT 1', { apiKey: KEY, fetchFn: broken });
    await expect(failure).rejects.toThrow(/\[key\]/);
    await expect(failure).rejects.not.toThrow(KEY);
    expect(scrub(`a ${KEY} b`, KEY)).toBe('a [key] b');
  });

  it('should retry 429 and 5xx and give up on other errors', async () => {
    const wait = jest.fn(() => Promise.resolve());
    const statuses = [429, 502];
    const fetchFn = jest.fn(() =>
      Promise.resolve(
        statuses.length > 0 ? new Response('', { status: statuses.shift() as number }) : ok([]),
      ),
    );

    await expect(runQuery('SELECT 1', { apiKey: KEY, fetchFn, wait })).resolves.toEqual([]);
    expect(wait).toHaveBeenCalledTimes(2);

    const notFound = jest.fn(() => Promise.resolve(new Response('', { status: 404 })));
    await expect(runQuery('SELECT 1', { apiKey: KEY, fetchFn: notFound, wait })).rejects.toThrow(
      /HTTP 404/,
    );
    expect(notFound).toHaveBeenCalledTimes(1);
  });

  it('should print field names and one country row from the probe, without the key', async () => {
    const fetchFn = jest.fn(() => Promise.resolve(ok([rows()[0]])));

    const lines = await probe({ apiKey: KEY, fetchFn });

    expect(lines.join('\n')).toContain('gid_0');
    expect(lines.join('\n')).not.toContain(KEY);
  });
});

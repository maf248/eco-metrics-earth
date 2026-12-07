import {
  GAIN_LOSS_TOLERANCE_KM2,
  buildMangrovesDataset,
  parseLocations,
  parseRestoration,
} from '../../../../scripts/lib/mangroves-transform.mjs';

import {
  CROSSWALK,
  FIXTURE_COUNTRIES,
  clone,
  countryAnswers,
  locationsAnswer,
  worldAnswers,
  type MangroveRows,
} from './mangroves-fixtures';

function input() {
  return {
    world: worldAnswers(),
    countries: FIXTURE_COUNTRIES.map(
      (iso): { iso: string; name: string; extent: MangroveRows; netChange: MangroveRows } => ({
        iso,
        name: iso,
        ...countryAnswers(iso),
      }),
    ),
    crosswalk: CROSSWALK,
    retrieved: '2026-12-06',
  };
}

function rowOf(rows: MangroveRows, year: number): Record<string, unknown> {
  return rows.data.find((row) => row.year === year) as Record<string, unknown>;
}

/** Scales every extent and every change by a factor, keeping the series consistent. */
function scale(answers: { extent: MangroveRows; netChange: MangroveRows }, factor: number) {
  for (const row of answers.extent.data) {
    row.value = (row.value as number) * factor;
  }
  for (const row of answers.netChange.data) {
    for (const key of ['net_change', 'gain', 'loss']) {
      row[key] = (row[key] as number) * factor;
    }
  }
}

describe('parseLocations', () => {
  it('should keep the countries with their numeric id and ignore the World and protected areas', () => {
    const countries = parseLocations(locationsAnswer());

    expect(countries.map(({ iso }) => iso).sort()).toEqual(['ARE', 'AUS', 'BRA', 'IDN']);
    expect(countries.find(({ iso }) => iso === 'BRA')).toEqual({
      iso: 'BRA',
      id: 1985,
      name: 'Brazil',
    });
  });

  it('should throw when a country has no numeric id', () => {
    const body = locationsAnswer();
    const country = body.data.find((entry) => entry.iso === 'BRA') as Record<string, unknown>;
    country.id = 'a-uuid';

    expect(() => parseLocations(body)).toThrow(/BRA has no numeric id/);
  });

  it('should throw when two countries share a code, or none is listed', () => {
    const body = locationsAnswer();
    body.data.push(
      clone(body.data.find((entry) => entry.iso === 'BRA') as Record<string, unknown>),
    );

    expect(() => parseLocations(body)).toThrow(/BRA appears twice/);
    expect(() => parseLocations({ data: [] })).toThrow(/no country/);
  });
});

describe('parseRestoration', () => {
  it('should read the World restorable area', () => {
    expect(parseRestoration(worldAnswers().restoration)).toEqual({
      year: 2020,
      restorableHectares: 818309.04,
      restorablePercent: 5.56,
      potentialScore: 68,
    });
  });

  it('should return null for an empty answer', () => {
    expect(parseRestoration({ data: {} })).toBeNull();
    expect(parseRestoration({})).toBeNull();
  });

  it('should throw for a present answer with a negative number', () => {
    const body = clone(worldAnswers().restoration) as { data: Record<string, number> };
    body.data.restorable_area = -1;

    expect(() => parseRestoration(body)).toThrow(/finite, non-negative/);
  });
});

describe('buildMangrovesDataset', () => {
  it('should put the World first and the countries by name with two decimals', () => {
    const { dataset } = buildMangrovesDataset(input());

    expect(dataset.entities.map(({ code }) => code)).toEqual([
      'OWID_WRL',
      'ARE',
      'AUS',
      'BRA',
      'IDN',
    ]);
    expect(dataset.entities[0]).toMatchObject({ iso2: null, name: 'World' });
    expect(dataset.entities[2]).toMatchObject({ code: 'AUS', iso2: 'AU' });
    expect(dataset).toMatchObject({
      version: 'v4.1.12',
      retrieved: '2026-12-06',
      startYear: 1985,
      endYear: 2025,
    });
    for (const entity of dataset.entities) {
      expect(entity.extent).toHaveLength(41);
      expect(entity.gain).toHaveLength(41);
      expect(entity.loss).toHaveLength(41);
      expect(entity.extent.every((value) => Math.round(value * 100) / 100 === value)).toBe(true);
    }
    expect(dataset.entities[0].extent[40]).toBe(147283.64);
    expect(dataset.restoration?.year).toBe(2020);
  });

  it('should produce the same output twice from the same answers', () => {
    expect(buildMangrovesDataset(input())).toEqual(buildMangrovesDataset(input()));
  });

  it('should null the gain and loss of 1986 in the World, whose split does not match its net change', () => {
    const { dataset, nulledYears } = buildMangrovesDataset(input());
    const world = dataset.entities[0];

    expect(world.gain[1]).toBeNull();
    expect(world.loss[1]).toBeNull();
    expect(world.extent[1]).toBe(146792.9);
    expect(world.gain[2]).not.toBeNull();
    expect(nulledYears.OWID_WRL).toEqual([1986]);
  });

  it('should keep the gain and loss of a year that is only 0.062 km2 off', () => {
    const answers = input();
    const row = rowOf(answers.world.netChange, 2023);
    row.gain = (row.gain as number) + 0.062;
    const { dataset } = buildMangrovesDataset(answers);

    expect(dataset.entities[0].gain[38]).not.toBeNull();
    expect(GAIN_LOSS_TOLERANCE_KM2).toBe(0.1);
  });

  it('should leave a country with no mangroves out', () => {
    const answers = input();
    answers.countries.push({
      iso: 'NZL',
      name: 'New Zealand',
      extent: { data: [] },
      netChange: { data: [] },
    });
    const { dataset } = buildMangrovesDataset(answers);

    expect(dataset.entities.map(({ code }) => code)).not.toContain('NZL');
  });

  it('should give a null restoration when the answer is empty', () => {
    const answers = input();
    answers.world.restoration = { data: {} };

    expect(buildMangrovesDataset(answers).dataset.restoration).toBeNull();
  });

  describe('series validation', () => {
    it('should throw when the country extents add up to more than the World', () => {
      const answers = input();
      for (const country of answers.countries) scale(country, 10);

      expect(() => buildMangrovesDataset(answers)).toThrow(/country extents add up/);
    });

    it('should throw for a gap in the years', () => {
      const answers = input();
      answers.world.extent.data = answers.world.extent.data.filter((row) => row.year !== 2001);

      expect(() => buildMangrovesDataset(answers)).toThrow(/contiguous, 2000 is followed by 2002/);
    });

    it('should throw when the series does not start in 1985', () => {
      const answers = input();
      answers.world.extent.data = answers.world.extent.data.filter((row) => row.year !== 1985);
      answers.world.netChange.data = answers.world.netChange.data.filter(
        (row) => row.year !== 1985,
      );

      expect(() => buildMangrovesDataset(answers)).toThrow(/starts in 1986, not 1985/);
    });

    it('should throw when the World extent is out of range', () => {
      const answers = input();
      scale(answers.world, 0.1);

      expect(() => buildMangrovesDataset(answers)).toThrow(/World extent .* outside/);
    });

    it('should throw when the net change is 5 km2 away from the extent change', () => {
      const answers = input();
      const row = rowOf(answers.world.netChange, 2000);
      row.net_change = (row.net_change as number) + 5;

      expect(() => buildMangrovesDataset(answers)).toThrow(/World 2000: the net change/);
    });

    it('should throw for a non-finite extent', () => {
      const answers = input();
      rowOf(answers.world.extent, 2010).value = null;

      expect(() => buildMangrovesDataset(answers)).toThrow(/extent is not a finite/);
    });

    it('should throw for a negative gain', () => {
      const answers = input();
      rowOf(answers.world.netChange, 2010).gain = -1;

      expect(() => buildMangrovesDataset(answers)).toThrow(/gain or loss is negative/);
    });

    it('should throw when the first year has a gain', () => {
      const answers = input();
      rowOf(answers.world.netChange, 1985).gain = 4;

      expect(() => buildMangrovesDataset(answers)).toThrow(/first year are not 0/);
    });

    it('should throw for an answer with an error instead of data', () => {
      const answers = input();
      answers.world.extent = { error: 'not found' } as unknown as MangroveRows;

      expect(() => buildMangrovesDataset(answers)).toThrow(/no data array/);
    });

    it('should throw for a country code outside the allowlist', () => {
      const answers = input();
      answers.crosswalk = new Map([['AUS', 'AU']]);

      expect(() => buildMangrovesDataset(answers)).toThrow(/not in the country code allowlist/);
    });

    it('should throw for a malformed retrieval date', () => {
      expect(() => buildMangrovesDataset({ ...input(), retrieved: 'today' })).toThrow(/YYYY-MM-DD/);
    });
  });

  describe('years with an inconsistent split', () => {
    /** Breaks the split of the given years of one country: its net change and extent stay. */
    function breakSplit(answers: ReturnType<typeof input>, years: number[]): void {
      const country = answers.countries.find(({ iso }) => iso === 'IDN');
      for (const year of years) {
        const row = rowOf((country as { netChange: MangroveRows }).netChange, year);
        row.gain = (row.gain as number) + 50;
      }
    }

    // Every fixture country already has 1986, so two more years make three.
    it('should accept three such years and null them', () => {
      const answers = input();
      breakSplit(answers, [2000, 2001]);
      const { dataset, nulledYears } = buildMangrovesDataset(answers);
      const indonesia = dataset.entities.find(({ code }) => code === 'IDN');

      expect(nulledYears.IDN).toEqual([1986, 2000, 2001]);
      expect(indonesia?.gain[15]).toBeNull();
      expect(indonesia?.loss[16]).toBeNull();
      expect(indonesia?.extent[15]).not.toBeNull();
    });

    it('should throw naming the entity for four such years', () => {
      const answers = input();
      breakSplit(answers, [2000, 2001, 2002]);

      expect(() => buildMangrovesDataset(answers)).toThrow(/IDN: gain minus loss differs/);
    });
  });
});

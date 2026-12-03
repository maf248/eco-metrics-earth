import {
  buildGlacierIntro,
  cumulativeSum,
  deriveGlobalLossFigure,
  deriveReferenceGlacierFigure,
  deriveSeaIceFigure,
  formatMetres,
  formatSignedGigatonnes,
  iceMetresFromWater,
  roundToTwoSignificantFigures,
  seaLevelMillimetres,
  yearRange,
} from '@/lib/glacierMeltingKeyFigures';

import { GLOBAL_MASS_CHANGE, REFERENCE_GLACIERS, SEA_ICE } from '../fixtures/glacierMelting';

describe('glacier melting helpers', () => {
  it('should round to two significant figures', () => {
    expect(roundToTwoSignificantFigures(6542)).toBe(6500);
    expect(roundToTwoSignificantFigures(0)).toBe(0);
    expect(roundToTwoSignificantFigures(-314.4)).toBe(-310);
  });

  it('should add values up in order', () => {
    expect(cumulativeSum([1, 2, 3])).toEqual([1, 3, 6]);
  });

  it('should convert gigatonnes to millimetres of sea level and water to ice', () => {
    expect(seaLevelMillimetres(362)).toBeCloseTo(1, 5);
    expect(iceMetresFromWater(0.9)).toBeCloseTo(1, 5);
  });

  it('should format ranges, metres and signed gigatonnes with a real minus sign', () => {
    expect(yearRange(2000, 2023)).toBe('2000–2023');
    expect(formatMetres(-28.04)).toBe('−28.0');
    expect(formatMetres(1.234, 2)).toBe('1.23');
    expect(formatSignedGigatonnes(-1474.4)).toBe('−1,474');
  });
});

describe('deriveReferenceGlacierFigure', () => {
  it('should derive 31 m of ice from 28 m of water equivalent', () => {
    const figure = deriveReferenceGlacierFigure(REFERENCE_GLACIERS);

    expect(figure).toBeDefined();
    expect(Math.round(figure?.waterMetres ?? 0)).toBe(28);
    expect(Math.round(figure?.iceMetres ?? 0)).toBe(31);
    expect(figure?.referenceYear).toBe(1970);
    expect(figure?.record).toEqual({ year: 2023, text: '−1.2' });
  });

  it('should be undefined for an empty series', () => {
    expect(
      deriveReferenceGlacierFigure({
        ...REFERENCE_GLACIERS,
        cumulative: [],
        annual: [],
        count: [],
      }),
    ).toBeUndefined();
  });
});

describe('deriveGlobalLossFigure', () => {
  it('should derive 6,542 Gt and 18 mm', () => {
    const figure = deriveGlobalLossFigure(GLOBAL_MASS_CHANGE);

    expect(Math.round(figure?.totalGigatonnes ?? 0)).toBe(6542);
    expect(figure?.gigatonnes).toBe(6542);
    expect(Math.round(figure?.seaLevelMillimetres ?? 0)).toBe(18);
    expect(figure?.halves?.first).toMatchObject({
      startYear: 2000,
      endYear: 2011,
      gigatonnesPerYear: 231,
    });
    expect(figure?.halves?.second).toMatchObject({
      startYear: 2012,
      endYear: 2023,
      gigatonnesPerYear: 314,
    });
  });

  it('should be undefined without years', () => {
    expect(deriveGlobalLossFigure({ ...GLOBAL_MASS_CHANGE, gt: [] })).toBeUndefined();
  });
});

describe('deriveSeaIceFigure', () => {
  it('should derive the Arctic September change from 10-year windows', () => {
    const figure = deriveSeaIceFigure(SEA_ICE);

    expect(figure?.percentText).toBe('−36%');
    expect(figure?.firstMean).toBe('7.21');
    expect(figure?.latestMean).toBe('4.61');
  });

  it('should be undefined with fewer than 20 September means', () => {
    const [arctic, antarctic] = SEA_ICE.hemispheres;
    const short = {
      ...SEA_ICE,
      hemispheres: [
        {
          ...arctic,
          september: { ...arctic.september, mean: arctic.september.mean.map(() => null) },
        },
        antarctic,
      ],
    };

    expect(deriveSeaIceFigure(short as typeof SEA_ICE)).toBeUndefined();
  });
});

describe('buildGlacierIntro', () => {
  it('should build the one-sentence intro from both figures', () => {
    expect(
      buildGlacierIntro(deriveGlobalLossFigure(GLOBAL_MASS_CHANGE), deriveSeaIceFigure(SEA_ICE)),
    ).toBe(
      'Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023, and Arctic summer sea ice is 36% smaller than in 1979–1988.',
    );
  });

  it('should keep only the clause that has data', () => {
    expect(buildGlacierIntro(deriveGlobalLossFigure(GLOBAL_MASS_CHANGE), undefined)).toMatch(
      /^Glaciers worldwide lost .* to 2023\.$/,
    );
    expect(buildGlacierIntro(undefined, deriveSeaIceFigure(SEA_ICE))).toMatch(
      /^Arctic summer sea ice is 36% smaller/,
    );
    expect(buildGlacierIntro(undefined, undefined)).toBeUndefined();
  });
});

describe('buildGlacierIntro clauses', () => {
  const window = { startYear: 1979, endYear: 1988 };
  const figure = (percent: number) => ({
    percent,
    percentText: `${percent}%`,
    firstMean: '7.00',
    latestMean: '7.35',
    firstWindow: window,
    latestWindow: { startYear: 2017, endYear: 2026 },
  });

  it('should say "larger" for a gain in sea ice', () => {
    expect(buildGlacierIntro(undefined, figure(5))).toBe(
      'Arctic summer sea ice is 5% larger than in 1979–1988.',
    );
  });

  it('should say "about the same" at zero change', () => {
    expect(buildGlacierIntro(undefined, figure(0))).toBe(
      'Arctic summer sea ice is about the same as in 1979–1988.',
    );
  });

  it('should say "gained" when the glaciers gained mass', () => {
    const loss = deriveGlobalLossFigure({
      ...GLOBAL_MASS_CHANGE,
      gt: GLOBAL_MASS_CHANGE.gt.map(() => 10),
    });

    expect(buildGlacierIntro(loss, undefined)).toMatch(
      /^Glaciers worldwide gained 240 billion tonnes/,
    );
  });
});

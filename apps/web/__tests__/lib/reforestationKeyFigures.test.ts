import {
  deriveCarbonFigure,
  deriveExpansionFigure,
  derivePlantedFigure,
  deriveReforestationKeyFigures,
  deriveRestorationFigure,
} from '@/lib/reforestationKeyFigures';

import { COMPOSITION, RESTORATION } from '../fixtures/reforestation';

describe('reforestation key figures', () => {
  it('should state expansion against deforestation for the latest period with both', () => {
    const figure = deriveExpansionFigure(RESTORATION);

    expect(figure).toMatchObject({
      id: 'expansion',
      value: '6.78 vs 10.9\u00a0Mha',
      label: 'Forest expansion vs deforestation, 2015-2025',
      lines: ['A year; a net loss of 4.12\u00a0Mha a year'],
    });
    expect(figure?.source).toContain('Global Forest Resources Assessment 2025');
  });

  it('should say only "A year" when the period has no net loss', () => {
    const fra = {
      ...RESTORATION.fra,
      values: RESTORATION.fra.values.filter(({ measure }) => measure !== 'netLoss'),
    };

    expect(deriveExpansionFigure({ fra })?.lines).toEqual(['A year']);
  });

  it('should leave the expansion figure out without a period that has both values', () => {
    const fra = {
      ...RESTORATION.fra,
      values: RESTORATION.fra.values.filter(({ measure }) => measure === 'expansion'),
    };

    expect(deriveExpansionFigure({ fra })).toBeUndefined();
  });

  it('should derive the planted growth from the World series', () => {
    const figure = derivePlantedFigure(COMPOSITION);

    expect(figure).toMatchObject({
      id: 'planted',
      value: '+7%',
      label: 'Planted forest since 1990',
    });
    expect(figure?.lines[0]).toContain('From 191.7 to 205.0');
  });

  it('should leave the planted figure out with fewer than two World years', () => {
    const [world, ...rest] = COMPOSITION.entities;
    const single = { ...world, planted: [1, null, null, null], natural: [1, null, null, null] };

    expect(derivePlantedFigure({ startYear: 1990, entities: [single, ...rest] })).toBeUndefined();
    expect(derivePlantedFigure({ startYear: 1990, entities: rest })).toBeUndefined();
  });

  it('should state the documented against the pledged restoration', () => {
    const figure = deriveRestorationFigure(RESTORATION);

    expect(figure.value).toBe('25%');
    expect(figure.lines).toEqual([
      '252 of about 1,000\u00a0Mha pledged is documented',
      'In 149 countries',
    ]);
    expect(figure.source).toBe('UNEP, FAO and the CBD Secretariat, 2026');
  });

  it('should state the net sink with the gross fluxes and the uncertainty', () => {
    const figure = deriveCarbonFigure(RESTORATION);

    expect(figure.value).toBe('7.6\u00a0GtCO2e a year');
    expect(figure.label).toBe("Forests' net carbon sink, 2001-2019");
    expect(figure.lines[0]).toContain('15.6');
    expect(figure.lines[0]).toContain('8.1');
    expect(figure.method).toContain('uncertain');
    expect(figure.method).toContain('49%');
  });

  it('should return the four figures in order when every section has data', () => {
    const figures = deriveReforestationKeyFigures({
      composition: COMPOSITION,
      restoration: RESTORATION,
    });

    expect(figures.map(({ id }) => id)).toEqual(['expansion', 'planted', 'restoration', 'carbon']);
  });

  it('should omit the planted figure without the composition section', () => {
    const figures = deriveReforestationKeyFigures({ restoration: RESTORATION });

    expect(figures.map(({ id }) => id)).toEqual(['expansion', 'restoration', 'carbon']);
  });

  it('should omit the cited figures without the restoration section', () => {
    const figures = deriveReforestationKeyFigures({ composition: COMPOSITION });

    expect(figures.map(({ id }) => id)).toEqual(['planted']);
  });

  it('should return no figures without any section', () => {
    expect(deriveReforestationKeyFigures({})).toEqual([]);
  });
});

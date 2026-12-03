import { buildReferenceGlaciersData } from '../../src/modules/glacier-melting/reference-glaciers.service';
import type { WgmsFile } from '../../src/modules/providers/wgms/wgms-client.service';
import { WGMS_ORIGIN } from '../../src/modules/providers/wgms/wgms.constants';
import { parseWgmsCsv } from '../../src/modules/providers/wgms/wgms.parser';

import { fixture } from './helpers';

const RETRIEVED_AT = '2026-12-02T10:00:00.000Z';

const file = (): WgmsFile => ({
  rows: parseWgmsCsv(fixture('mb_ref.csv')),
  retrievedAt: RETRIEVED_AT,
});

describe('buildReferenceGlaciersData', () => {
  it('should drop the years before 1970 and keep 1970 as the reference', () => {
    const { data } = buildReferenceGlaciersData(file());

    expect(data).toMatchObject({ startYear: 1970, endYear: 2025, referenceYear: 1970 });
    expect(data.annual).toHaveLength(56);
    expect(data.count).toHaveLength(56);
    expect(data.cumulative).toHaveLength(56);
    expect(data.annual[0]).toBe(-287);
    expect(data.count[0]).toBe(35);
    expect(data.cumulative[0]).toBe(0);
  });

  it('should keep the cumulative value as the sum of the annual values from 1971', () => {
    const { data } = buildReferenceGlaciersData(file());

    const sum = data.annual.slice(1).reduce((total, value) => total + value, 0);
    expect(Math.abs(data.cumulative.at(-1)! - sum)).toBeLessThan(56);
    expect(data.cumulative.at(-1)).toBe(-28109);
  });

  it('should carry the WGMS origin and the time of the download', () => {
    const result = buildReferenceGlaciersData(file());

    expect(result.data.origin).toBe(WGMS_ORIGIN);
    expect(result.lastUpdated).toBe(RETRIEVED_AT);
  });

  it('should follow the latest year of the file', () => {
    const shorter = file();
    shorter.rows = shorter.rows.filter(({ year }) => year <= 2024);

    expect(buildReferenceGlaciersData(shorter).data.endYear).toBe(2024);
  });
});

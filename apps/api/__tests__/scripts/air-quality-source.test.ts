import {
  AIR_QUALITY_SOURCES,
  detectSourceChanges,
  latestCompletedEdition,
} from '../../../../scripts/lib/air-quality-source.mjs';

const readmeRow = (year: number, status: string): string =>
  `| [\`AQLI Annual Update ${year} data/\`](./data/) | ${year} release | ${status} |`;

const README = [
  readmeRow(2026, 'In preparation'),
  readmeRow(2025, 'Latest completed release'),
  readmeRow(2024, 'Archived'),
].join('\n');

const unchanged = {
  aqliReadme: README,
  exposure: { status: 200, lastModified: AIR_QUALITY_SOURCES.exposure.lastModified },
  nextExposure: { status: 404, lastModified: null },
};

describe('latestCompletedEdition', () => {
  it('should read the completed release, not one in preparation', () => {
    expect(latestCompletedEdition(README)).toBe(2025);
  });

  it('should return null when no release is named', () => {
    expect(latestCompletedEdition('# AQLI')).toBeNull();
    expect(latestCompletedEdition(null)).toBeNull();
  });
});

describe('detectSourceChanges', () => {
  it('should find nothing when the sources match', () => {
    expect(detectSourceChanges(unchanged)).toEqual([]);
  });

  it('should report a newer AQLI release', () => {
    expect(
      detectSourceChanges({
        ...unchanged,
        aqliReadme: readmeRow(2026, 'Latest completed release'),
      }),
    ).toEqual(['AQLI finalized its 2026 release, newer than the bundled 2025.']);
  });

  it('should report a README that names no release', () => {
    expect(detectSourceChanges({ ...unchanged, aqliReadme: null })[0]).toContain(
      'check it by hand',
    );
  });

  it('should report a SatPM file that moved, was revised or has a successor', () => {
    expect(
      detectSourceChanges({ ...unchanged, exposure: { status: 404, lastModified: null } })[0],
    ).toContain('HTTP 404');
    expect(
      detectSourceChanges({ ...unchanged, exposure: { status: 200, lastModified: 'later' } })[0],
    ).toContain('was revised');
    expect(
      detectSourceChanges({ ...unchanged, nextExposure: { status: 200, lastModified: null } })[0],
    ).toContain('one more year');
  });
});

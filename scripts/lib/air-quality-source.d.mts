/** Types of the source identities and change detection, for the Jest suite that imports them from TypeScript. */

export interface AirQualitySources {
  lifeExpectancy: {
    edition: number;
    fileUrl: string;
    readmeUrl: string;
    pageUrl: string;
    lastUpdated: string;
  };
  exposure: {
    fileUrl: string;
    lastModified: string;
    nextFileUrl: string;
    pageUrl: string;
    lastUpdated: string;
  };
  sources: { dataYear: number; fileUrl: string; pageUrl: string; lastUpdated: string };
}

export interface FileHead {
  status: number;
  lastModified: string | null | undefined;
}

export const AIR_QUALITY_SOURCES: AirQualitySources;

export function latestCompletedEdition(readme: string | null | undefined): number | null;
export function detectSourceChanges(
  input: { aqliReadme: string | null | undefined; exposure: FileHead; nextExposure: FileHead },
  sources?: AirQualitySources,
): string[];

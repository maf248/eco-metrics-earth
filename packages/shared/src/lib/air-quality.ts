import type { CountryEntity, DatasetIdentity } from './country-series';
import type { DataSourceOrigin } from './data-sources';

/** The World Health Organization's 2021 guideline for annual PM2.5, in µg/m³. */
export const WHO_PM25_GUIDELINE = 5;

/** Seven times the guideline, in µg/m³; the site calls PM2.5 above it extreme. */
export const EXTREME_PM25 = 35;

/** OWID entity code of the European Union (27 members), served with the emissions. */
export const EU27_ENTITY_CODE = 'OWID_EU27';

/** PM2.5 of one place, year-aligned from `Pm25Data.startYear`; `null` means no value. */
export interface Pm25Entity extends CountryEntity {
  /** Population-weighted annual concentration in µg/m³, rounded to 1 decimal. */
  pm25: (number | null)[];
}

/** Payload of `GET /api/v1/air-quality/pm25`: every place plus World. */
export interface Pm25Data {
  startYear: number;
  /** Latest year with a value. */
  endYear: number;
  /** `µg/m³`. */
  unit: string;
  dataset: DatasetIdentity;
  /** SatPM (Washington University in St. Louis), which produced every value served. */
  origin: DataSourceOrigin;
  /** World first, then places ordered by name. */
  entities: Pm25Entity[];
}

/** The pollutants served by the emissions endpoint, in the order they are offered. */
export const AIR_POLLUTANT_IDS = ['so2', 'nox', 'bc', 'nh3'] as const;

export type AirPollutantId = (typeof AIR_POLLUTANT_IDS)[number];

export interface AirPollutant {
  id: AirPollutantId;
  /** Display name, e.g. `Sulfur dioxide (SO₂)`. */
  name: string;
}

/** Emissions of one entity by pollutant, year-aligned; `null` means no value, never zero. */
export type AirEmissionsEntity = CountryEntity & Record<AirPollutantId, (number | null)[]>;

/** Payload of `GET /api/v1/air-quality/emissions`: every country, World and the EU27. */
export interface AirEmissionsData {
  startYear: number;
  endYear: number;
  /** `thousand tonnes`. */
  unit: string;
  dataset: DatasetIdentity;
  /** Community Emissions Data System (CEDS), which produced every value served. */
  origin: DataSourceOrigin;
  pollutants: AirPollutant[];
  /** World first, then entities ordered by name. */
  entities: AirEmissionsEntity[];
}

/** Publication a static air quality dataset comes from. */
export interface AirQualityPublication {
  title: string;
  citation: string;
}

/** Years of life lost in one place, year-aligned from `LifeExpectancyData.startYear`. */
export interface LifeExpectancyEntity extends CountryEntity {
  /** Population the source weights the place with: one value for every year. */
  population: number;
  /** Years of life lost to human-made PM2.5 above the guideline, rounded to 2 decimals. */
  yearsLost: (number | null)[];
}

/** Payload of `GET /api/v1/air-quality/life-expectancy`. */
export interface LifeExpectancyData {
  startYear: number;
  endYear: number;
  dataset: AirQualityPublication;
  /** World (the population-weighted average) first, then places ordered by name. */
  entities: LifeExpectancyEntity[];
}

/** Payload of `GET /api/v1/air-quality/exposure`: shares of the world's population, in percent. */
export interface Pm25ExposureData {
  startYear: number;
  endYear: number;
  dataset: AirQualityPublication;
  /** At or above `WHO_PM25_GUIDELINE`, one value per year. */
  aboveGuideline: number[];
  /** At or above `EXTREME_PM25`, one value per year. */
  aboveExtreme: number[];
}

/** Source groups of PM2.5; `other` is always listed last. */
export const PM25_SOURCE_IDS = [
  'homes',
  'windblownDust',
  'industry',
  'energy',
  'otherDust',
  'agriculture',
  'transport',
  'waste',
  'fires',
  'other',
] as const;

export type Pm25SourceId = (typeof PM25_SOURCE_IDS)[number];

export interface Pm25Source {
  id: Pm25SourceId;
  name: string;
  /** What the group holds, in plain words. */
  description: string;
}

/** Shares (percent, 1 decimal) of a place's PM2.5 by source group. */
export interface Pm25SourcesEntity extends CountryEntity {
  shares: Record<Pm25SourceId, number>;
}

/** Payload of `GET /api/v1/air-quality/sources`. */
export interface Pm25SourcesData {
  year: number;
  dataset: AirQualityPublication;
  sources: Pm25Source[];
  /** World first, then countries ordered by name. */
  entities: Pm25SourcesEntity[];
}

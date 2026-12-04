import { Injectable } from '@nestjs/common';

import {
  type MetricSeries,
  type PlasticCountriesData,
  type PlasticCountryEntity,
  WORLD_ENTITY_CODE,
  iso2ForEntityCode,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import { roundTo } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import { PlasticPollutionDatasetsService } from './plastic-pollution-datasets.service';
import {
  COTTOM_ORIGIN,
  PLASTIC_COUNTRIES_CHART_TAB,
  PLASTIC_COUNTRIES_SNAPSHOT_KEY,
  PLASTIC_COUNTRIES_YEAR,
  PLASTIC_MIN_COUNTRIES,
  PLASTIC_PER_PERSON_CHART,
  PLASTIC_PER_PERSON_METADATA_UNIT,
  PLASTIC_PER_PERSON_UNIT,
  PLASTIC_POLLUTION_CATEGORY,
  PLASTIC_TOTAL_CHART,
  PLASTIC_TOTAL_METADATA_UNIT,
  PLASTIC_TOTAL_UNIT,
} from './plastic-pollution.constants';

/** Totals keep one decimal of a tonne, far more precise than the model; per person values keep three. */
const TOTAL_DECIMALS = 1;
const PER_PERSON_DECIMALS = 3;

export interface BuildPlasticCountriesInput {
  /** Raw total plastic pollution (tonnes), one series per entity. */
  total: MetricSeries[];
  /** Raw pollution per person (kg), one series per entity. */
  perCapita: MetricSeries[];
  /** Raw plastic waste generation per person (kg), one series per entity. */
  waste: MetricSeries[];
  /** Metadata of the three indicators: their units and the dataset's identity. */
  metadata: {
    total: OwidIndicatorMetadata;
    perCapita: OwidIndicatorMetadata;
    waste: OwidIndicatorMetadata;
  };
  /** Entity codes allowed in the response (countries, Kosovo and World). */
  allowedCodes: ReadonlySet<string>;
  /** Cited share of the total burned in the open. */
  openBurningShare: number;
}

export interface PlasticCountriesResult {
  data: PlasticCountriesData;
  /** The provider's own timestamp. */
  lastUpdated: string;
}

const LABEL = 'Plastic pollution by country';

function assertUnit(metadata: OwidIndicatorMetadata, expected: string): void {
  if (metadata.unit !== expected) {
    throw new ProviderDataError(
      `${LABEL} indicator ${metadata.id} has unit "${metadata.unit}", expected "${expected}"`,
    );
  }
}

/** The value of the estimate year per entity code; any other year is a provider failure. */
function valuesOf(
  series: MetricSeries[],
  allowedCodes: ReadonlySet<string>,
  decimals: number,
  name: string,
): Map<string, { name: string; value: number | null }> {
  const values = new Map<string, { name: string; value: number | null }>();
  for (const { entityCode, entityName, points } of series) {
    if (!allowedCodes.has(entityCode)) {
      continue;
    }
    const other = points.find(
      ({ year, value }) => year !== PLASTIC_COUNTRIES_YEAR && value !== null,
    );
    if (other) {
      throw new ProviderDataError(
        `${LABEL} ${name} of ${entityCode} is for ${other.year}, expected ${PLASTIC_COUNTRIES_YEAR}`,
      );
    }
    const point = points.find(({ year }) => year === PLASTIC_COUNTRIES_YEAR);
    values.set(entityCode, {
      name: entityName,
      value: point?.value === null || point === undefined ? null : roundTo(point.value, decimals),
    });
  }
  return values;
}

/**
 * Pure assembly of the endpoint payload: World first, then every allowlisted country by name,
 * whatever the charts returned. A blank stays `null`, never zero. Throws `ProviderDataError` when a
 * unit changed, a value is for another year, World has no total or fewer than 150 countries have
 * one.
 */
export function buildPlasticCountriesData(
  input: BuildPlasticCountriesInput,
): PlasticCountriesResult {
  const { metadata, allowedCodes, openBurningShare } = input;
  assertUnit(metadata.total, PLASTIC_TOTAL_METADATA_UNIT);
  assertUnit(metadata.perCapita, PLASTIC_PER_PERSON_METADATA_UNIT);
  assertUnit(metadata.waste, PLASTIC_PER_PERSON_METADATA_UNIT);

  const total = valuesOf(input.total, allowedCodes, TOTAL_DECIMALS, 'total');
  const perCapita = valuesOf(input.perCapita, allowedCodes, PER_PERSON_DECIMALS, 'per person');
  const waste = valuesOf(input.waste, allowedCodes, PER_PERSON_DECIMALS, 'waste per person');

  if ((total.get(WORLD_ENTITY_CODE)?.value ?? null) === null) {
    throw new ProviderDataError(`${LABEL} response has no total for World`);
  }
  const countriesWithTotal = [...total].filter(
    ([code, { value }]) => code !== WORLD_ENTITY_CODE && value !== null,
  ).length;
  if (countriesWithTotal < PLASTIC_MIN_COUNTRIES) {
    throw new ProviderDataError(
      `${LABEL} response has ${countriesWithTotal} countries with a total, expected at least ${PLASTIC_MIN_COUNTRIES}`,
    );
  }

  const codes = new Set([...total.keys(), ...perCapita.keys(), ...waste.keys()]);
  const entities: PlasticCountryEntity[] = [...codes].map((code) => ({
    code,
    iso2: iso2ForEntityCode(code),
    name: (total.get(code) ?? perCapita.get(code) ?? waste.get(code))?.name ?? code,
    total: total.get(code)?.value ?? null,
    perCapita: perCapita.get(code)?.value ?? null,
    wastePerCapita: waste.get(code)?.value ?? null,
  }));
  entities.sort((a, b) =>
    a.code === WORLD_ENTITY_CODE
      ? -1
      : b.code === WORLD_ENTITY_CODE
        ? 1
        : a.name.localeCompare(b.name, 'en'),
  );

  return {
    data: {
      year: PLASTIC_COUNTRIES_YEAR,
      unit: PLASTIC_TOTAL_UNIT,
      perCapitaUnit: PLASTIC_PER_PERSON_UNIT,
      dataset: { name: metadata.total.datasetName, version: metadata.total.datasetVersion },
      origin: COTTOM_ORIGIN,
      openBurningShare,
      entities,
    },
    lastUpdated: metadata.total.updatedAt,
  };
}

@Injectable()
export class PlasticCountriesService {
  private readonly allowedCodes = listCountryEntityCodes();
  private readonly allowedCodeSet: ReadonlySet<string> = new Set(this.allowedCodes);

  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
    private readonly datasets: PlasticPollutionDatasetsService,
  ) {
    this.providerStatus.registerCategory(PLASTIC_POLLUTION_CATEGORY, [COTTOM_ORIGIN]);
  }

  /**
   * Cottom et al.'s 2020 estimate of every country plus World. A provider failure serves the
   * stored last good payload (`stale: true`) when there is one; without it the error becomes 502.
   */
  getCountries(): Promise<Snapshotted<PlasticCountriesResult>> {
    return this.snapshots.resolve(PLASTIC_COUNTRIES_SNAPSHOT_KEY, () => this.assemble());
  }

  private async assemble(): Promise<PlasticCountriesResult> {
    const options = { tab: PLASTIC_COUNTRIES_CHART_TAB, country: this.allowedCodes } as const;
    const [total, perCapita, waste, totalMeta, perCapitaMeta, wasteMeta] = await Promise.all([
      this.owid.getGrapherSeries(PLASTIC_TOTAL_CHART.slug, {
        ...options,
        column: PLASTIC_TOTAL_CHART.column,
      }),
      this.owid.getGrapherSeries(PLASTIC_PER_PERSON_CHART.slug, {
        ...options,
        column: PLASTIC_PER_PERSON_CHART.perCapitaColumn,
      }),
      this.owid.getGrapherSeries(PLASTIC_PER_PERSON_CHART.slug, {
        ...options,
        column: PLASTIC_PER_PERSON_CHART.wasteColumn,
      }),
      this.owid.getIndicatorMetadata(PLASTIC_TOTAL_CHART.metadataIndicatorId),
      this.owid.getIndicatorMetadata(PLASTIC_PER_PERSON_CHART.perCapitaMetadataIndicatorId),
      this.owid.getIndicatorMetadata(PLASTIC_PER_PERSON_CHART.wasteMetadataIndicatorId),
    ]);

    const result = buildPlasticCountriesData({
      total,
      perCapita,
      waste,
      metadata: { total: totalMeta, perCapita: perCapitaMeta, waste: wasteMeta },
      allowedCodes: this.allowedCodeSet,
      openBurningShare: this.datasets.getOpenBurningShare(),
    });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}

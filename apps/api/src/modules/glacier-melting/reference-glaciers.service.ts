import { Injectable } from '@nestjs/common';

import type { ReferenceGlaciersData } from '@eco-metrics/shared';

import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { WgmsClient, type WgmsFile } from '../providers/wgms/wgms-client.service';
import { WgmsStatus } from '../providers/wgms/wgms-status';
import { WGMS_ORIGIN, WGMS_REFERENCE_YEAR } from '../providers/wgms/wgms.constants';

import {
  GLACIER_MELTING_CATEGORY,
  GLACIER_MELTING_SNAPSHOT_KEYS,
} from './glacier-melting.constants';

export interface ReferenceGlaciersResult {
  data: ReferenceGlaciersData;
  /** Time of the download: the CSV has no timestamp of its own. */
  lastUpdated: string;
}

/**
 * Pure assembly of the reference glacier payload: the years from 1970 (WGMS warns that earlier
 * values need caution, and the series rests on 5 glaciers in 1950 against about 60 now) as
 * year-aligned arrays. The parser has already checked that the years are contiguous, that 1970 is
 * in the file with a cumulative value of 0 and that the cumulative column adds the annual values.
 */
export function buildReferenceGlaciersData(file: WgmsFile): ReferenceGlaciersResult {
  const rows = file.rows.filter(({ year }) => year >= WGMS_REFERENCE_YEAR);

  return {
    data: {
      startYear: rows[0].year,
      endYear: rows[rows.length - 1].year,
      referenceYear: WGMS_REFERENCE_YEAR,
      count: rows.map(({ count }) => count),
      annual: rows.map(({ annual }) => annual),
      cumulative: rows.map(({ cumulative }) => cumulative),
      origin: WGMS_ORIGIN,
    },
    lastUpdated: file.retrievedAt,
  };
}

@Injectable()
export class ReferenceGlaciersService {
  constructor(
    private readonly wgms: WgmsClient,
    private readonly providerStatus: WgmsStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(GLACIER_MELTING_CATEGORY);
  }

  /** The reference glacier series, resolved through its own snapshot. */
  getReferenceGlaciers(): Promise<Snapshotted<ReferenceGlaciersResult>> {
    return this.snapshots.resolve(GLACIER_MELTING_SNAPSHOT_KEYS.referenceGlaciers, () =>
      this.assemble(),
    );
  }

  private async assemble(): Promise<ReferenceGlaciersResult> {
    const result = buildReferenceGlaciersData(await this.wgms.getReferenceGlaciers());
    this.providerStatus.recordRetrieval(result.lastUpdated);

    return result;
  }
}

import { Injectable } from '@nestjs/common';

import type { RedListData } from '@eco-metrics/shared';

import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { GbifClient, type GbifChecklist } from '../providers/gbif/gbif-client.service';
import { GbifStatus } from '../providers/gbif/gbif-status';
import { GBIF_DATASET_URL, IUCN_RED_LIST_ORIGIN } from '../providers/gbif/gbif.constants';

import {
  ENDANGERED_SPECIES_CATEGORY,
  ENDANGERED_SPECIES_SNAPSHOT_KEYS,
  SPECIES_GROUP_NAMES,
} from './endangered-species.constants';

export interface RedListResult {
  data: RedListData;
  /** The dataset's `modified` timestamp. */
  lastUpdated: string;
}

/**
 * Pure assembly of the red list payload from the parsed GBIF result: the eight overall counts,
 * the groups in their fixed order with their display names, the dataset identity (release date
 * from `pubDate`) and the origin. Counts only: no total, no percentage. Never mutates its input.
 */
export function buildRedListData(checklist: GbifChecklist): RedListResult {
  const { dataset } = checklist;

  return {
    data: {
      dataset: {
        title: dataset.title,
        doi: dataset.doi,
        url: GBIF_DATASET_URL,
        publishedAt: dataset.publishedAt,
      },
      counts: { ...checklist.overall },
      groups: checklist.groups.map(({ id, counts }) => ({
        id,
        name: SPECIES_GROUP_NAMES[id],
        counts: { ...counts },
      })),
      origin: IUCN_RED_LIST_ORIGIN,
    },
    lastUpdated: dataset.modified,
  };
}

@Injectable()
export class RedListService {
  constructor(
    private readonly gbif: GbifClient,
    private readonly providerStatus: GbifStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(ENDANGERED_SPECIES_CATEGORY);
  }

  /**
   * The IUCN Red List counts, resolved through their own snapshot: a GBIF failure (any of the ten
   * requests) serves the stored last good payload, never a partial one.
   */
  getRedList(): Promise<Snapshotted<RedListResult>> {
    return this.snapshots.resolve(ENDANGERED_SPECIES_SNAPSHOT_KEYS.redList, () => this.assemble());
  }

  private async assemble(): Promise<RedListResult> {
    const result = buildRedListData(await this.gbif.getChecklist());
    this.providerStatus.recordUpdate(result.lastUpdated);

    return result;
  }
}

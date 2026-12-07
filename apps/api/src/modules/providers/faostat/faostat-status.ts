import { Injectable } from '@nestjs/common';

import type { EcoCategory } from '@eco-metrics/shared';

import { FAOSTAT_PUBLISHER } from '../../../common/publishers/publishers';
import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../../data-sources/data-source-contributor';

import { FAOSTAT_ORIGIN } from './faostat.constants';

export const FAOSTAT_DATA_SOURCE_ID = 'faostat';

/**
 * The single place where FAOSTAT is declared as a live data source. Categories call
 * {@link registerCategory} once and {@link recordFile} after each fresh read: the zip's own
 * `Last-Modified` date is the provider's timestamp (basis `provider`); when the server sent none,
 * the time of the download is used (basis `retrieval`). It never calls the provider, because the
 * catalog is collected at bootstrap.
 */
@Injectable()
@DataSourceContributor()
export class FaostatStatus implements DataSourceContributorProvider {
  private readonly categories = new Set<EcoCategory>();
  private readonly createdAt = new Date().toISOString();
  private latest: { at: string; basis: 'provider' | 'retrieval' } | undefined;

  registerCategory(category: EcoCategory): void {
    this.categories.add(category);
  }

  /** Keeps the latest time, whatever the order of calls; the provider's date wins over a download time. */
  recordFile(file: { lastModified?: string; retrievedAt: string }): void {
    const candidate =
      file.lastModified === undefined
        ? { at: file.retrievedAt, basis: 'retrieval' as const }
        : { at: file.lastModified, basis: 'provider' as const };

    if (
      this.latest === undefined ||
      (candidate.basis === 'provider' && this.latest.basis === 'retrieval') ||
      (candidate.basis === this.latest.basis &&
        Date.parse(candidate.at) > Date.parse(this.latest.at))
    ) {
      this.latest = candidate;
    }
  }

  getDataSources(): DataSourceContribution[] {
    if (this.categories.size === 0) {
      return [];
    }

    const categories = [...this.categories].sort();

    return [
      {
        kind: 'provider',
        source: {
          id: FAOSTAT_DATA_SOURCE_ID,
          ...FAOSTAT_PUBLISHER,
          description:
            'Planted and naturally regenerating forest area by country from the FAOSTAT Land ' +
            'Use domain.',
          categories,
          lastUpdated: this.latest?.at ?? this.createdAt,
          lastUpdatedBasis: this.latest?.basis ?? 'retrieval',
          origins: [{ ...FAOSTAT_ORIGIN, categories }],
        },
      },
    ];
  }
}

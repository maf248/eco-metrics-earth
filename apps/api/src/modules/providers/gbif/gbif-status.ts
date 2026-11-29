import { Injectable } from '@nestjs/common';

import type { EcoCategory } from '@eco-metrics/shared';

import { GBIF_PUBLISHER } from '../../../common/publishers/publishers';
import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../../data-sources/data-source-contributor';

import { IUCN_RED_LIST_ORIGIN } from './gbif.constants';

export const GBIF_DATA_SOURCE_ID = 'gbif';

/**
 * The single place where GBIF is declared as a live data source. Categories call
 * {@link registerCategory} once and {@link recordUpdate} after each fresh retrieval; it never
 * calls the provider, because the catalog is collected at bootstrap.
 */
@Injectable()
@DataSourceContributor()
export class GbifStatus implements DataSourceContributorProvider {
  private readonly categories = new Set<EcoCategory>();
  private readonly createdAt = new Date().toISOString();
  private latestProviderUpdate: string | undefined;

  registerCategory(category: EcoCategory): void {
    this.categories.add(category);
  }

  /** Keeps the latest `modified` timestamp of the dataset, whatever the order of calls. */
  recordUpdate(modified: string): void {
    if (
      this.latestProviderUpdate === undefined ||
      Date.parse(modified) > Date.parse(this.latestProviderUpdate)
    ) {
      this.latestProviderUpdate = modified;
    }
  }

  getDataSources(): DataSourceContribution[] {
    if (this.categories.size === 0) {
      return [];
    }

    return [
      {
        kind: 'provider',
        source: {
          id: GBIF_DATA_SOURCE_ID,
          ...GBIF_PUBLISHER,
          description:
            'Species counts per IUCN Red List category, from the Red List checklist that the ' +
            'IUCN publishes on the Global Biodiversity Information Facility.',
          categories: [...this.categories].sort(),
          lastUpdated: this.latestProviderUpdate ?? this.createdAt,
          lastUpdatedBasis: this.latestProviderUpdate === undefined ? 'retrieval' : 'provider',
          origins: [{ ...IUCN_RED_LIST_ORIGIN, categories: [...this.categories].sort() }],
        },
      },
    ];
  }
}

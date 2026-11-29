import { Injectable } from '@nestjs/common';

import type { EcoCategory } from '@eco-metrics/shared';

import { WORLD_BANK_PUBLISHER } from '../../../common/publishers/publishers';
import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../../data-sources/data-source-contributor';

import { THREATENED_SPECIES_ORIGINS } from './world-bank.constants';

export const WORLD_BANK_DATA_SOURCE_ID = 'world-bank';

/**
 * The single place where the World Bank is declared as a live data source (the static
 * `waste-recycling` dataset is a separate entry with its own id). Categories call
 * {@link registerCategory} once and {@link recordUpdate} after each fresh retrieval; it never
 * calls the provider, because the catalog is collected at bootstrap.
 */
@Injectable()
@DataSourceContributor()
export class WorldBankStatus implements DataSourceContributorProvider {
  private readonly categories = new Set<EcoCategory>();
  private readonly createdAt = new Date().toISOString();
  private latestProviderUpdate: string | undefined;

  registerCategory(category: EcoCategory): void {
    this.categories.add(category);
  }

  /** Keeps the latest `meta.lastupdated`, whatever the order of calls. */
  recordUpdate(lastUpdated: string): void {
    if (
      this.latestProviderUpdate === undefined ||
      Date.parse(lastUpdated) > Date.parse(this.latestProviderUpdate)
    ) {
      this.latestProviderUpdate = lastUpdated;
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
          id: WORLD_BANK_DATA_SOURCE_ID,
          ...WORLD_BANK_PUBLISHER,
          description:
            'Threatened species counts per country and group from the World Bank Open Data ' +
            'indicators.',
          categories,
          lastUpdated: this.latestProviderUpdate ?? this.createdAt,
          lastUpdatedBasis: this.latestProviderUpdate === undefined ? 'retrieval' : 'provider',
          origins: THREATENED_SPECIES_ORIGINS.map((origin) => ({ ...origin, categories })),
        },
      },
    ];
  }
}

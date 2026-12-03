import { Injectable } from '@nestjs/common';

import type { EcoCategory } from '@eco-metrics/shared';

import { WGMS_PUBLISHER } from '../../../common/publishers/publishers';
import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../../data-sources/data-source-contributor';

import { WGMS_ORIGIN } from './wgms.constants';

export const WGMS_DATA_SOURCE_ID = 'wgms';

/**
 * The single place where WGMS is declared as a live data source. The CSV
 * carries no timestamp, so the basis is always `retrieval`: the time of the
 * latest fresh read ({@link recordRetrieval}) or of the application start.
 */
@Injectable()
@DataSourceContributor()
export class WgmsStatus implements DataSourceContributorProvider {
  private readonly categories = new Set<EcoCategory>();
  private lastRetrieval = new Date().toISOString();

  registerCategory(category: EcoCategory): void {
    this.categories.add(category);
  }

  recordRetrieval(retrievedAt: string): void {
    if (Date.parse(retrievedAt) > Date.parse(this.lastRetrieval)) {
      this.lastRetrieval = retrievedAt;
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
          id: WGMS_DATA_SOURCE_ID,
          ...WGMS_PUBLISHER,
          description:
            'Mean annual mass balance of the reference glaciers, published by the World Glacier ' +
            'Monitoring Service.',
          categories: [...this.categories].sort(),
          lastUpdated: this.lastRetrieval,
          lastUpdatedBasis: 'retrieval',
          origins: [{ ...WGMS_ORIGIN, categories: [...this.categories].sort() }],
        },
      },
    ];
  }
}

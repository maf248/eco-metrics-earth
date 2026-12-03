import { Injectable } from '@nestjs/common';

import type { EcoCategory } from '@eco-metrics/shared';

import { NSIDC_PUBLISHER } from '../../../common/publishers/publishers';
import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../../data-sources/data-source-contributor';

import { NSIDC_ORIGIN } from './nsidc.constants';

export const NSIDC_DATA_SOURCE_ID = 'nsidc';

/**
 * The single place where NSIDC is declared as a live data source. The files
 * carry no timestamp, so the basis is always `retrieval`: the time of the
 * latest fresh read ({@link recordRetrieval}) or of the application start.
 */
@Injectable()
@DataSourceContributor()
export class NsidcStatus implements DataSourceContributorProvider {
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
          id: NSIDC_DATA_SOURCE_ID,
          ...NSIDC_PUBLISHER,
          description:
            'Daily Arctic and Antarctic sea ice extent and its 1981-2010 average from the Sea Ice ' +
            'Index, published by the National Snow and Ice Data Center.',
          categories: [...this.categories].sort(),
          lastUpdated: this.lastRetrieval,
          lastUpdatedBasis: 'retrieval',
          origins: [{ ...NSIDC_ORIGIN, categories: [...this.categories].sort() }],
        },
      },
    ];
  }
}

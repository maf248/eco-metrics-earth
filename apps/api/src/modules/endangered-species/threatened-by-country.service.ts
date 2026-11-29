import { Injectable } from '@nestjs/common';

import type { ThreatenedByCountryData } from '@eco-metrics/shared';

import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { WorldBankClient } from '../providers/world-bank/world-bank-client.service';
import { WorldBankStatus } from '../providers/world-bank/world-bank-status';
import { THREATENED_SPECIES_ORIGINS } from '../providers/world-bank/world-bank.constants';
import type { WorldBankThreatenedSpecies } from '../providers/world-bank/world-bank.parser';

import {
  ENDANGERED_SPECIES_CATEGORY,
  ENDANGERED_SPECIES_SNAPSHOT_KEYS,
} from './endangered-species.constants';

export interface ThreatenedByCountryResult {
  data: ThreatenedByCountryData;
  /** The World Bank's `meta.lastupdated`. */
  lastUpdated: string;
}

/**
 * Pure assembly of the payload: the reported values of the countries sorted by name (`null` stays
 * `null`) and the origins. No total and no percentage is computed. Never mutates its input.
 */
export function buildThreatenedByCountryData(
  parsed: WorldBankThreatenedSpecies,
): ThreatenedByCountryResult {
  return {
    data: {
      year: parsed.year,
      countries: parsed.countries
        .map(({ code, name, mammals, birds, fish, plants }) => ({
          code,
          name,
          mammals,
          birds,
          fish,
          plants,
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'en')),
      origins: THREATENED_SPECIES_ORIGINS.map((origin) => ({ ...origin })),
    },
    lastUpdated: parsed.lastUpdated,
  };
}

@Injectable()
export class ThreatenedByCountryService {
  constructor(
    private readonly worldBank: WorldBankClient,
    private readonly providerStatus: WorldBankStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(ENDANGERED_SPECIES_CATEGORY);
  }

  /** Threatened species by country for 2022, resolved through its own snapshot. */
  getThreatenedByCountry(): Promise<Snapshotted<ThreatenedByCountryResult>> {
    return this.snapshots.resolve(ENDANGERED_SPECIES_SNAPSHOT_KEYS.threatenedByCountry, () =>
      this.assemble(),
    );
  }

  private async assemble(): Promise<ThreatenedByCountryResult> {
    const result = buildThreatenedByCountryData(await this.worldBank.getThreatenedSpecies());
    this.providerStatus.recordUpdate(result.lastUpdated);

    return result;
  }
}

import { ProviderDataError } from '../../common/errors/provider-error';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import { MIN_WORLD_YEARS } from './wildfires.constants';

/** Throws when the indicator is not in the unit the payload states. */
export function requireUnit(
  label: string,
  { id, unit }: OwidIndicatorMetadata,
  expected: string,
): void {
  if (unit !== expected) {
    throw new ProviderDataError(
      `${label} indicator ${id} has unit "${unit}", expected "${expected}"`,
    );
  }
}

/** Throws when World has fewer values than a real series would. */
export function requireWorldYears(label: string, values: readonly (number | null)[] = []): void {
  if (values.filter((value) => value !== null).length < MIN_WORLD_YEARS) {
    throw new ProviderDataError(
      `${label} response has fewer than ${MIN_WORLD_YEARS} years of values for World`,
    );
  }
}

/** The indicator id of a chart column. Throws when the chart no longer has the column. */
export function requireIndicatorId(
  label: string,
  ids: Record<string, number>,
  column: string,
): number {
  const id = ids[column];
  if (id === undefined) {
    throw new ProviderDataError(`${label} chart has no "${column}" column`);
  }
  return id;
}

import type { EcoCategory } from '@eco-metrics/shared';

/**
 * The category that tests of a "coming soon" placeholder leave out of the real registry and
 * skeleton record. Every category has live data in production, so a placeholder only exists as a
 * test double: no production code carries a flag for it.
 */
export const PLACEHOLDER_CATEGORY: EcoCategory = 'reforestation';

/** A copy of a record keyed by category, without the entry of `category`. */
export function withoutCategory<T extends object>(
  record: T,
  category: EcoCategory = PLACEHOLDER_CATEGORY,
): T {
  return Object.fromEntries(Object.entries(record).filter(([key]) => key !== category)) as T;
}

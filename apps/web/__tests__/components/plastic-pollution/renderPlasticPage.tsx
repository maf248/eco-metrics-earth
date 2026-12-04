import { render, screen } from '@testing-library/react';

import {
  PlasticPollutionContent,
  type PlasticPollutionPayloads,
} from '@/components/plastic-pollution/PlasticPollutionContent';
import type { SectionState } from '@/components/ProviderBackedContent';
import type { SectionStates } from '@/lib/categoryPages';

import {
  COUNTRIES,
  COUNTRIES_META,
  LEAKAGE,
  LEAKAGE_META,
  OUTLOOK,
  OUTLOOK_META,
  PLASTICS_USE,
  PLASTICS_USE_META,
  WASTE,
  WASTE_META,
} from '../../fixtures/plasticPollution';

type States = SectionStates<PlasticPollutionPayloads>;

export const fresh = <P extends { meta: unknown }>(payload: P): SectionState<never> =>
  ({ kind: 'fresh', payload }) as unknown as SectionState<never>;

export const allFresh = (): States => ({
  plasticsUse: fresh({ data: PLASTICS_USE, meta: PLASTICS_USE_META }),
  waste: fresh({ data: WASTE, meta: WASTE_META }),
  leakage: fresh({ data: LEAKAGE, meta: LEAKAGE_META }),
  countries: fresh({ data: COUNTRIES, meta: COUNTRIES_META }),
  outlook: fresh({ data: OUTLOOK, meta: OUTLOOK_META }),
});

/** The whole page with every section fresh, or with some states overridden. */
export const renderPage = (overrides: Record<string, unknown> = {}) =>
  render(<PlasticPollutionContent states={{ ...allFresh(), ...overrides } as States} />);

export const sectionOf = (name: string) => screen.getByRole('region', { name });

export const WASTE_SECTION = 'What happens to plastic waste';
export const LEAKAGE_SECTION = 'Plastic leakage into nature and the ocean';
export const COUNTRIES_SECTION = 'Plastic pollution by country';
export const OUTLOOK_SECTION = 'Plastic pollution outlook to 2060';

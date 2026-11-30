import type { AirQualityPublication, DataSourcePublisher, Pm25Source } from '@eco-metrics/shared';

import { AIR_QUALITY_LICENSE } from './air-quality.constants';

/** A bundled dataset: its file, who publishes it and the publication it comes from. */
export interface StaticDatasetDefinition {
  /** Catalog id. */
  id: string;
  file: string;
  name: string;
  publisher: DataSourcePublisher;
  publication: AirQualityPublication;
  publishedYear: number;
}

export const LIFE_EXPECTANCY_DATASET: StaticDatasetDefinition = {
  id: 'air-quality-life-expectancy',
  file: 'air-quality-life-expectancy.json',
  name: 'Years of life lost to air pollution',
  publisher: {
    provider: 'Energy Policy Institute at the University of Chicago',
    license: AIR_QUALITY_LICENSE.name,
    sourceUrl: 'https://aqli.epic.uchicago.edu/',
  },
  publication: {
    title: 'Air Quality Life Index (AQLI), Annual Update 2025',
    citation:
      'Energy Policy Institute at the University of Chicago (EPIC). 2025. Air Quality Life Index ' +
      '(AQLI), Annual Update 2025. Country dataset.',
  },
  publishedYear: 2025,
};

export const EXPOSURE_DATASET: StaticDatasetDefinition = {
  id: 'air-quality-exposure',
  file: 'air-quality-exposure.json',
  name: 'People exposed to PM2.5 above the WHO guideline',
  publisher: {
    provider: 'SatPM, Washington University in St. Louis',
    license: AIR_QUALITY_LICENSE.name,
    sourceUrl: 'https://www.satpm.org/v5-gl-06',
  },
  publication: {
    title: 'SatPM V5.GL.06 region summaries',
    citation:
      'van Donkelaar, A., and others. 2021. Monthly Global Estimates of Fine Particulate Matter ' +
      'and Their Uncertainty. Environmental Science & Technology. doi:10.1021/acs.est.1c05309. ' +
      'SatPM V5.GL.06 annual region summaries with population above thresholds.',
  },
  publishedYear: 2021,
};

export const SOURCES_DATASET: StaticDatasetDefinition = {
  id: 'air-quality-sources',
  file: 'air-quality-sources.json',
  name: 'Sources of PM2.5 by country',
  publisher: {
    provider: 'McDuffie et al. 2021, Nature Communications',
    license: AIR_QUALITY_LICENSE.name,
    sourceUrl: 'https://doi.org/10.1038/s41467-021-23853-y',
  },
  publication: {
    title:
      'Source sector and fuel contributions to ambient PM2.5 and attributable mortality across multiple spatial scales',
    citation:
      'McDuffie, E. E., Martin, R. V., Spadaro, J. V., Burnett, R., Smith, S. J., O’Rourke, P., ' +
      'Hammer, M. S., van Donkelaar, A., Bindle, L., Shah, V., Jaeglé, L., Luo, G., Yu, F., ' +
      'Adeniran, J. A., Lin, J., and Brauer, M. 2021. Source sector and fuel contributions to ' +
      'ambient PM2.5 and attributable mortality across multiple spatial scales. Nature ' +
      'Communications 12, 3594. doi:10.1038/s41467-021-23853-y.',
  },
  publishedYear: 2021,
};

/** Names and descriptions of the source groups, in the shared order. */
export const PM25_SOURCES: readonly Pm25Source[] = [
  {
    id: 'homes',
    name: 'Homes',
    description: 'Wood, charcoal, coal and other fuels burned at home to cook and keep warm',
  },
  {
    id: 'windblownDust',
    name: 'Desert dust',
    description: 'Dust lifted by the wind, mostly from deserts',
  },
  {
    id: 'industry',
    name: 'Industry',
    description: 'Factories, refineries and other industrial plants',
  },
  {
    id: 'energy',
    name: 'Power plants',
    description: 'Electricity and heat made from coal, gas, oil and biofuels',
  },
  {
    id: 'otherDust',
    name: 'Human-made dust',
    description: 'Dust from roads, building work, combustion and industry',
  },
  {
    id: 'agriculture',
    name: 'Farming',
    description: 'Ammonia from manure and fertilizer, which turns into particles in the air',
  },
  {
    id: 'transport',
    name: 'Transport',
    description: 'Cars, trucks, trains, ships and other vehicles and engines',
  },
  {
    id: 'waste',
    name: 'Burning waste',
    description: 'Trash burned in the open and waste treatment',
  },
  {
    id: 'fires',
    name: 'Fires',
    description: 'Forest, grassland and peat fires and the burning of crop leftovers',
  },
  {
    id: 'other',
    name: 'Other and unexplained',
    description: 'Shops and offices, solvents, natural sources and what the model cannot assign',
  },
];

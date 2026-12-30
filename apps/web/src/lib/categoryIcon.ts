import type React from 'react';

import {
  AirQualityIcon,
  BottleIcon,
  Co2EmissionsIcon,
  DeforestationIcon,
  EndangeredSpeciesIcon,
  GlacierMeltingIcon,
  GlobalTemperatureIcon,
  OceanHealthIcon,
  ReforestationIcon,
  EnergySourcesIcon,
  SiteLogoIcon,
  WasteRecyclingIcon,
  WaterFootprintIcon,
  WildfiresIcon,
} from '@/components/icons';
import type { EcoCategory } from '@eco-metrics/shared';

type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

/**
 * Maps each EcoCategory slug to its inline SVG React component.
 */
export const CATEGORY_ICONS: Record<EcoCategory, IconComponent> = {
  'waste-recycling': WasteRecyclingIcon,
  'air-quality': AirQualityIcon,
  'endangered-species': EndangeredSpeciesIcon,
  'global-temperature': GlobalTemperatureIcon,
  deforestation: DeforestationIcon,
  wildfires: WildfiresIcon,
  'ocean-health': OceanHealthIcon,
  'co2-emissions': Co2EmissionsIcon,
  reforestation: ReforestationIcon,
  'glacier-melting': GlacierMeltingIcon,
  'plastic-pollution': BottleIcon,
  'energy-sources': EnergySourcesIcon,
  'water-footprint': WaterFootprintIcon,
};

export function getCategoryIcon(slug: string): IconComponent {
  const icon = CATEGORY_ICONS[slug as EcoCategory];
  if (!icon && process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.warn(`[categoryIcon] No icon registered for slug: "${slug}". Falling back to default.`);
  }
  return icon ?? SiteLogoIcon;
}

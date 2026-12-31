export type { ApiResponse, ApiResponseMeta } from './lib/api-response';
export { ECO_CATEGORIES } from './lib/eco-category';
export type { EcoCategory } from './lib/eco-category';
export type { DataSourceAttribution } from './lib/data-source-attribution';
export type {
  DataSourceLicense,
  DataSourceOrigin,
  DataSourcePublication,
  DataSourcePublisher,
  DataSourcesCatalog,
  DataSourceTimestampBasis,
  LiveDataSource,
  LiveDataSourceOrigin,
  StaticDataSource,
} from './lib/data-sources';
export type { MetricPoint, MetricSeries } from './lib/metric-series';
export type {
  WaterFootprintCategory,
  WaterFootprintProduct,
  WaterFootprintWaterType,
} from './lib/water-footprint';
export {
  waterFootprintCategorySlugMap,
  waterFootprintWaterTypeLabels,
} from './lib/water-footprint';
export type { Co2EmissionsData, Co2EmissionsEntity, Co2EmissionsMetric } from './lib/co2-emissions';
export {
  ISO3_TO_ISO2,
  KOSOVO_ENTITY_CODE,
  WORLD_ENTITY_CODE,
  iso2ForEntityCode,
  listCountryEntityCodes,
} from './lib/country-codes';
export type { CountryEntity, DatasetIdentity } from './lib/country-series';
export type {
  GlobalTemperatureData,
  GlobalTemperatureEntity,
  GlobalTemperatureGlobal,
} from './lib/global-temperature';
export type {
  OceanHeatContentData,
  OceanHeatDepth,
  OceanHeatSource,
  OceanPhData,
  OceanSeaLevelData,
  OceanSeaLevelMission,
  OceanSstAnomalyData,
  OceanSstAnomalyRegion,
  OceanSstDailyData,
  OceanSstDailyPoint,
  OceanSstStatus,
} from './lib/ocean-health';
export { TREE_COVER_LOSS_DRIVER_IDS } from './lib/deforestation';
export type {
  ForestAreaData,
  ForestAreaEntity,
  TreeCoverLossData,
  TreeCoverLossDriver,
  TreeCoverLossDriverId,
  TreeCoverLossEntity,
} from './lib/deforestation';
export { BURNED_LAND_COVER_IDS, WILDFIRE_WEEKS } from './lib/wildfires';
export type {
  BurnedAreaData,
  BurnedAreaEntity,
  BurnedAreaToDateData,
  BurnedAreaToDateEntity,
  BurnedLandCoverData,
  BurnedLandCoverId,
  WildfireEmissionsData,
  WildfireEmissionsEntity,
} from './lib/wildfires';
export {
  IUCN_CATEGORY_CODES,
  SPECIES_GROUP_IDS,
  THREATENED_GROUP_IDS,
} from './lib/endangered-species';
export type {
  IucnCategoryCode,
  IucnCategoryCounts,
  LivingPlanetIndexData,
  LivingPlanetIndexRegion,
  RedListData,
  RedListGroup,
  SpeciesGroupId,
  ThreatenedByCountryData,
  ThreatenedCountry,
  ThreatenedGroupId,
} from './lib/endangered-species';
export { ENERGY_SOURCE_IDS, RENEWABLE_SOURCE_IDS } from './lib/energy-sources';
export type { EnergySourceId, EnergySourcesData, EnergySourcesEntity } from './lib/energy-sources';
export type {
  WasteComposition,
  WasteCompositionGroup,
  WasteCountry,
  WasteDatasetInfo,
  WasteGeneration,
  WasteRecyclingData,
  WasteRecyclingSummary,
  WasteTreatment,
  WasteTreatmentGroup,
  WasteWorldGeneration,
} from './lib/waste-recycling';
export {
  GLACIER_GT_PER_MM_SEA_LEVEL,
  ICE_TO_WATER_RATIO,
  SEA_ICE_HEMISPHERE_IDS,
} from './lib/glacier-melting';
export type {
  GlacierGlobalMassChangeData,
  GlacierPublication,
  GlacierRegion,
  GlacierRegionsData,
  ReferenceGlaciersData,
  SeaIceData,
  SeaIceDay,
  SeaIceHemisphere,
  SeaIceHemisphereId,
} from './lib/glacier-melting';
export {
  AIR_POLLUTANT_IDS,
  EU27_ENTITY_CODE,
  EXTREME_PM25,
  PM25_SOURCE_IDS,
  WHO_PM25_GUIDELINE,
} from './lib/air-quality';
export type {
  AirEmissionsData,
  AirEmissionsEntity,
  AirPollutant,
  AirPollutantId,
  AirQualityPublication,
  LifeExpectancyData,
  LifeExpectancyEntity,
  Pm25Data,
  Pm25Entity,
  Pm25ExposureData,
  Pm25Source,
  Pm25SourceId,
  Pm25SourcesData,
  Pm25SourcesEntity,
} from './lib/air-quality';
export {
  PLASTIC_FATE_IDS,
  PLASTIC_REGION_IDS,
  PLASTIC_SCENARIO_IDS,
  PLASTIC_WORLD_REGION_ID,
} from './lib/plastic-pollution';
export type {
  PlasticApplication,
  PlasticCountriesData,
  PlasticCountryEntity,
  PlasticEnvironmentRegion,
  PlasticFateId,
  PlasticFloatingEstimate,
  PlasticGarbagePatch,
  PlasticLeakageData,
  PlasticLeakageRegion,
  PlasticOutlookData,
  PlasticPublication,
  PlasticRegionId,
  PlasticScenario,
  PlasticScenarioId,
  PlasticsUseData,
  PlasticWasteData,
  PlasticWasteRegion,
} from './lib/plastic-pollution';
export { FOREST_EXPANSION_PERIOD_IDS } from './lib/reforestation';
export type {
  CitedFigure,
  ForestCarbonFluxes,
  ForestCompositionData,
  ForestCompositionEntity,
  ForestExpansionData,
  ForestExpansionEntity,
  ForestExpansionPeriod,
  ForestExpansionPeriodId,
  ForestRecovery,
  FraGlobalFigures,
  FraGlobalValue,
  MangroveEntity,
  MangroveRestoration,
  MangrovesData,
  PledgedPlantations,
  RegenerationPotential,
  RestorationData,
  RestorationPledges,
  TreeCount,
  TreeCoverChangeCountry,
  TreeCoverChangeData,
} from './lib/reforestation';

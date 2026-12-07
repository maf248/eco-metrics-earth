import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService) {}

  get port(): number {
    return this.configService.getOrThrow<number>('PORT');
  }

  get nodeEnv(): string {
    return this.configService.getOrThrow<string>('NODE_ENV');
  }

  get corsOrigins(): (string | RegExp)[] {
    const rawOrigin = this.configService.getOrThrow<string>('CORS_ORIGIN');
    const origins: (string | RegExp)[] = rawOrigin.split(',').map((entry) => entry.trim());

    const pattern = this.configService.get<string>('CORS_ORIGIN_PATTERN');
    if (pattern) {
      origins.push(new RegExp(pattern));
    }

    return origins;
  }

  /** Whether Swagger/OpenAPI UI is enabled (default: false). Set SWAGGER_ENABLED=true in .env for local dev. */
  get swaggerEnabled(): boolean {
    return this.configService.get<string>('SWAGGER_ENABLED') === 'true';
  }

  get owidGrapherBaseUrl(): string {
    return this.configService.getOrThrow<string>('OWID_GRAPHER_BASE_URL');
  }

  get owidApiBaseUrl(): string {
    return this.configService.getOrThrow<string>('OWID_API_BASE_URL');
  }

  get owidHttpTimeoutMs(): number {
    return this.configService.getOrThrow<number>('OWID_HTTP_TIMEOUT_MS');
  }

  get owidCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('OWID_CACHE_TTL_SECONDS');
  }

  get copernicusClimatePulseBaseUrl(): string {
    return this.configService.getOrThrow<string>('COPERNICUS_CLIMATE_PULSE_BASE_URL');
  }

  get copernicusClimatePulseCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS');
  }

  get noaaLsaBaseUrl(): string {
    return this.configService.getOrThrow<string>('NOAA_LSA_BASE_URL');
  }

  get noaaLsaCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('NOAA_LSA_CACHE_TTL_SECONDS');
  }

  get gbifBaseUrl(): string {
    return this.configService.getOrThrow<string>('GBIF_BASE_URL');
  }

  get gbifCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('GBIF_CACHE_TTL_SECONDS');
  }

  get worldBankBaseUrl(): string {
    return this.configService.getOrThrow<string>('WORLD_BANK_BASE_URL');
  }

  get worldBankCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('WORLD_BANK_CACHE_TTL_SECONDS');
  }

  get wgmsBaseUrl(): string {
    return this.configService.getOrThrow<string>('WGMS_BASE_URL');
  }

  get wgmsCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('WGMS_CACHE_TTL_SECONDS');
  }

  get nsidcBaseUrl(): string {
    return this.configService.getOrThrow<string>('NSIDC_BASE_URL');
  }

  get nsidcCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('NSIDC_CACHE_TTL_SECONDS');
  }

  get faostatBulkBaseUrl(): string {
    return this.configService.getOrThrow<string>('FAOSTAT_BULK_BASE_URL');
  }

  get faostatCacheTtlSeconds(): number {
    return this.configService.getOrThrow<number>('FAOSTAT_CACHE_TTL_SECONDS');
  }

  /** Number of trusted reverse-proxy hops in front of the API (Express `trust proxy`). Default: 0. */
  get trustProxyHops(): number {
    return this.configService.get<number>('TRUST_PROXY_HOPS') ?? 0;
  }

  /** Secret required in `X-Internal-Api-Key` on every request. Undefined when unset or empty. */
  get internalApiKey(): string | undefined {
    // Trimmed like the web side does: a secret created with `openssl rand | gcloud` ends in '\n'.
    const key = this.configService.get<string>('INTERNAL_API_KEY')?.trim();
    return key ? key : undefined;
  }

  /** GCS bucket that holds provider snapshots. Undefined (persistence disabled) when unset or empty. */
  get snapshotBucket(): string | undefined {
    const bucket = this.configService.get<string>('SNAPSHOT_BUCKET');
    return bucket ? bucket : undefined;
  }

  /** Object prefix of this environment inside the snapshot bucket (`production`, `development`). */
  get snapshotPrefix(): string | undefined {
    const prefix = this.configService.get<string>('SNAPSHOT_PREFIX');
    return prefix ? prefix : undefined;
  }

  /** Pino log level: `LOG_LEVEL` when set, else `info` (production), `debug` (development), `silent` (test). */
  get logLevel(): string {
    const explicit = this.configService.get<string>('LOG_LEVEL');
    if (explicit) {
      return explicit;
    }

    switch (this.nodeEnv) {
      case 'production':
        return 'info';
      case 'test':
        return 'silent';
      default:
        return 'debug';
    }
  }

  /** GCP project id used to build Cloud Logging trace fields. Undefined when unset or empty. */
  get gcpProjectId(): string | undefined {
    const projectId = this.configService.get<string>('GCP_PROJECT_ID');
    return projectId ? projectId : undefined;
  }
}

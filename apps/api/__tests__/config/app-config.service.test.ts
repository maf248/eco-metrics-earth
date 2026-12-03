import { ConfigService } from '@nestjs/config';

import { AppConfigService } from '../../src/config/app-config.service';

describe('AppConfigService', () => {
  function buildService(env: Record<string, unknown>): AppConfigService {
    const configService = {
      getOrThrow: jest.fn((key: string) => {
        const value = env[key];
        if (value === undefined) {
          throw new Error(`Configuration key "${key}" does not exist`);
        }
        return value;
      }),
      get: jest.fn((key: string) => env[key]),
    } as unknown as ConfigService;
    return new AppConfigService(configService);
  }

  describe('port', () => {
    it('should return the numeric value from ConfigService when PORT is set', () => {
      const service = buildService({ PORT: 4000 });
      expect(service.port).toBe(4000);
    });

    it('should throw when PORT is not in config', () => {
      const service = buildService({});
      expect(() => service.port).toThrow('PORT');
    });
  });

  describe('nodeEnv', () => {
    it('should return the configured string when NODE_ENV is set', () => {
      const service = buildService({ NODE_ENV: 'production' });
      expect(service.nodeEnv).toBe('production');
    });

    it('should throw when NODE_ENV is not in config', () => {
      const service = buildService({});
      expect(() => service.nodeEnv).toThrow('NODE_ENV');
    });
  });

  describe('corsOrigins', () => {
    it('should return a single origin as a one-entry array when CORS_ORIGIN is set', () => {
      const service = buildService({
        CORS_ORIGIN: 'https://eco-metrics.earth',
      });
      expect(service.corsOrigins).toEqual(['https://eco-metrics.earth']);
    });

    it('should return multiple trimmed origins when CORS_ORIGIN is a comma-separated list', () => {
      const service = buildService({
        CORS_ORIGIN: 'http://localhost:3000, https://eco-metrics.earth',
      });
      expect(service.corsOrigins).toEqual(['http://localhost:3000', 'https://eco-metrics.earth']);
    });

    it('should append the compiled RegExp as the last element when CORS_ORIGIN_PATTERN is set', () => {
      const service = buildService({
        CORS_ORIGIN: 'https://eco-metrics.earth',
        CORS_ORIGIN_PATTERN: '^https://eco-metrics-earth-[a-z0-9-]+\\.vercel\\.app$',
      });
      const origins = service.corsOrigins;
      expect(origins).toHaveLength(2);
      expect(origins[0]).toBe('https://eco-metrics.earth');
      expect(origins[1]).toBeInstanceOf(RegExp);
      expect(
        (origins[1] as RegExp).test('https://eco-metrics-earth-abc123-some-scope.vercel.app'),
      ).toBe(true);
    });

    it('should return only string origins when CORS_ORIGIN_PATTERN is absent', () => {
      const service = buildService({
        CORS_ORIGIN: 'http://localhost:3000',
      });
      expect(service.corsOrigins).toEqual(['http://localhost:3000']);
    });

    it('should return only string origins when CORS_ORIGIN_PATTERN is empty', () => {
      const service = buildService({
        CORS_ORIGIN: 'http://localhost:3000',
        CORS_ORIGIN_PATTERN: '',
      });
      expect(service.corsOrigins).toEqual(['http://localhost:3000']);
    });

    it('should throw when CORS_ORIGIN is not in config', () => {
      const service = buildService({});
      expect(() => service.corsOrigins).toThrow('CORS_ORIGIN');
    });
  });

  describe('swaggerEnabled', () => {
    it('should return true when SWAGGER_ENABLED is "true"', () => {
      const service = buildService({ SWAGGER_ENABLED: 'true' });
      expect(service.swaggerEnabled).toBe(true);
    });

    it('should return false when SWAGGER_ENABLED is "false"', () => {
      const service = buildService({ SWAGGER_ENABLED: 'false' });
      expect(service.swaggerEnabled).toBe(false);
    });

    it('should return false when SWAGGER_ENABLED is not in config', () => {
      const service = buildService({});
      expect(service.swaggerEnabled).toBe(false);
    });
  });

  describe('owidGrapherBaseUrl', () => {
    it('should return the configured OWID_GRAPHER_BASE_URL', () => {
      const service = buildService({ OWID_GRAPHER_BASE_URL: 'https://owid.example.com/grapher' });
      expect(service.owidGrapherBaseUrl).toBe('https://owid.example.com/grapher');
    });

    it('should throw when OWID_GRAPHER_BASE_URL is not in config', () => {
      const service = buildService({});
      expect(() => service.owidGrapherBaseUrl).toThrow('OWID_GRAPHER_BASE_URL');
    });
  });

  describe('owidApiBaseUrl', () => {
    it('should return the configured OWID_API_BASE_URL', () => {
      const service = buildService({ OWID_API_BASE_URL: 'https://api.owid.example.com/v1' });
      expect(service.owidApiBaseUrl).toBe('https://api.owid.example.com/v1');
    });

    it('should throw when OWID_API_BASE_URL is not in config', () => {
      const service = buildService({});
      expect(() => service.owidApiBaseUrl).toThrow('OWID_API_BASE_URL');
    });
  });

  describe('owidHttpTimeoutMs', () => {
    it('should return the configured OWID_HTTP_TIMEOUT_MS', () => {
      const service = buildService({ OWID_HTTP_TIMEOUT_MS: 30000 });
      expect(service.owidHttpTimeoutMs).toBe(30000);
    });

    it('should throw when OWID_HTTP_TIMEOUT_MS is not in config', () => {
      const service = buildService({});
      expect(() => service.owidHttpTimeoutMs).toThrow('OWID_HTTP_TIMEOUT_MS');
    });
  });

  describe('owidCacheTtlSeconds', () => {
    it('should return the configured OWID_CACHE_TTL_SECONDS', () => {
      const service = buildService({ OWID_CACHE_TTL_SECONDS: 3600 });
      expect(service.owidCacheTtlSeconds).toBe(3600);
    });

    it('should throw when OWID_CACHE_TTL_SECONDS is not in config', () => {
      const service = buildService({});
      expect(() => service.owidCacheTtlSeconds).toThrow('OWID_CACHE_TTL_SECONDS');
    });
  });

  describe('provider getters (Copernicus, NOAA LSA, GBIF, World Bank, WGMS, NSIDC)', () => {
    it.each([
      ['copernicusClimatePulseBaseUrl', 'COPERNICUS_CLIMATE_PULSE_BASE_URL', 'https://a.example/s'],
      ['copernicusClimatePulseCacheTtlSeconds', 'COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS', 120],
      ['noaaLsaBaseUrl', 'NOAA_LSA_BASE_URL', 'https://b.example/slr'],
      ['noaaLsaCacheTtlSeconds', 'NOAA_LSA_CACHE_TTL_SECONDS', 7200],
      ['gbifBaseUrl', 'GBIF_BASE_URL', 'https://c.example/v1'],
      ['gbifCacheTtlSeconds', 'GBIF_CACHE_TTL_SECONDS', 7200],
      ['worldBankBaseUrl', 'WORLD_BANK_BASE_URL', 'https://d.example/v2'],
      ['worldBankCacheTtlSeconds', 'WORLD_BANK_CACHE_TTL_SECONDS', 7200],
      ['wgmsBaseUrl', 'WGMS_BASE_URL', 'https://e.example/faq'],
      ['wgmsCacheTtlSeconds', 'WGMS_CACHE_TTL_SECONDS', 7200],
      ['nsidcBaseUrl', 'NSIDC_BASE_URL', 'https://f.example/G02135'],
      ['nsidcCacheTtlSeconds', 'NSIDC_CACHE_TTL_SECONDS', 7200],
    ] as const)('should return %s from %s', (getter, name, value) => {
      const service = buildService({ [name]: value });

      expect(service[getter]).toBe(value);
    });

    it.each([
      ['copernicusClimatePulseBaseUrl', 'COPERNICUS_CLIMATE_PULSE_BASE_URL'],
      ['copernicusClimatePulseCacheTtlSeconds', 'COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS'],
      ['noaaLsaBaseUrl', 'NOAA_LSA_BASE_URL'],
      ['noaaLsaCacheTtlSeconds', 'NOAA_LSA_CACHE_TTL_SECONDS'],
      ['gbifBaseUrl', 'GBIF_BASE_URL'],
      ['gbifCacheTtlSeconds', 'GBIF_CACHE_TTL_SECONDS'],
      ['worldBankBaseUrl', 'WORLD_BANK_BASE_URL'],
      ['worldBankCacheTtlSeconds', 'WORLD_BANK_CACHE_TTL_SECONDS'],
      ['wgmsBaseUrl', 'WGMS_BASE_URL'],
      ['wgmsCacheTtlSeconds', 'WGMS_CACHE_TTL_SECONDS'],
      ['nsidcBaseUrl', 'NSIDC_BASE_URL'],
      ['nsidcCacheTtlSeconds', 'NSIDC_CACHE_TTL_SECONDS'],
    ] as const)('should throw when %s is not in config', (getter, name) => {
      const service = buildService({});

      expect(() => service[getter]).toThrow(name);
    });
  });

  describe('trustProxyHops', () => {
    it('should return the configured hop count', () => {
      const service = buildService({ TRUST_PROXY_HOPS: 1 });
      expect(service.trustProxyHops).toBe(1);
    });

    it('should default to 0 when TRUST_PROXY_HOPS is not in config', () => {
      const service = buildService({});
      expect(service.trustProxyHops).toBe(0);
    });
  });

  describe('internalApiKey', () => {
    it('should return the configured key', () => {
      const service = buildService({ INTERNAL_API_KEY: 'k'.repeat(32) });
      expect(service.internalApiKey).toBe('k'.repeat(32));
    });

    it('should return undefined when the key is not set', () => {
      const service = buildService({});
      expect(service.internalApiKey).toBeUndefined();
    });

    it('should trim surrounding whitespace such as a trailing newline', () => {
      const service = buildService({ INTERNAL_API_KEY: `${'k'.repeat(32)}\n` });
      expect(service.internalApiKey).toBe('k'.repeat(32));
    });

    it('should return undefined when the key is only whitespace', () => {
      const service = buildService({ INTERNAL_API_KEY: ' \n' });
      expect(service.internalApiKey).toBeUndefined();
    });

    it('should return undefined when the key is an empty string', () => {
      const service = buildService({ INTERNAL_API_KEY: '' });
      expect(service.internalApiKey).toBeUndefined();
    });
  });

  describe('snapshotBucket and snapshotPrefix', () => {
    it('should return both when they are set', () => {
      const service = buildService({ SNAPSHOT_BUCKET: 'my-bucket', SNAPSHOT_PREFIX: 'production' });
      expect(service.snapshotBucket).toBe('my-bucket');
      expect(service.snapshotPrefix).toBe('production');
    });

    it('should return undefined when they are not in config', () => {
      const service = buildService({});
      expect(service.snapshotBucket).toBeUndefined();
      expect(service.snapshotPrefix).toBeUndefined();
    });

    it('should return undefined when they are empty strings', () => {
      const service = buildService({ SNAPSHOT_BUCKET: '', SNAPSHOT_PREFIX: '' });
      expect(service.snapshotBucket).toBeUndefined();
      expect(service.snapshotPrefix).toBeUndefined();
    });
  });

  describe('logLevel', () => {
    it.each([
      ['production', 'info'],
      ['development', 'debug'],
      ['test', 'silent'],
    ])('should default to the %s level %s when LOG_LEVEL is unset', (nodeEnv, expected) => {
      const service = buildService({ NODE_ENV: nodeEnv });
      expect(service.logLevel).toBe(expected);
    });

    it.each(['production', 'development', 'test'])(
      'should return the explicit LOG_LEVEL when NODE_ENV is %s',
      (nodeEnv) => {
        const service = buildService({ NODE_ENV: nodeEnv, LOG_LEVEL: 'warn' });
        expect(service.logLevel).toBe('warn');
      },
    );
  });

  describe('gcpProjectId', () => {
    it('should return the project id when set', () => {
      const service = buildService({ GCP_PROJECT_ID: 'my-project' });
      expect(service.gcpProjectId).toBe('my-project');
    });

    it('should return undefined when unset or empty', () => {
      expect(buildService({}).gcpProjectId).toBeUndefined();
      expect(buildService({ GCP_PROJECT_ID: '' }).gcpProjectId).toBeUndefined();
    });
  });
});

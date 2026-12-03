import { envValidationSchema } from '../../src/config/env-validation.schema';

describe('envValidationSchema', () => {
  function validate(env: Record<string, unknown>) {
    return envValidationSchema.validate(env, {
      allowUnknown: true,
      abortEarly: true,
    });
  }

  describe('CORS_ORIGIN', () => {
    it('should accept a single valid origin', () => {
      const { error, value } = validate({ CORS_ORIGIN: 'https://eco-metrics.earth' });
      expect(error).toBeUndefined();
      expect(value.CORS_ORIGIN).toBe('https://eco-metrics.earth');
    });

    it('should accept a comma-separated list of valid origins', () => {
      const { error, value } = validate({
        CORS_ORIGIN: 'http://localhost:3000,https://eco-metrics.earth',
      });
      expect(error).toBeUndefined();
      expect(value.CORS_ORIGIN).toBe('http://localhost:3000,https://eco-metrics.earth');
    });

    it('should tolerate whitespace around commas', () => {
      const { error, value } = validate({
        CORS_ORIGIN: 'http://localhost:3000 , https://eco-metrics.earth',
      });
      expect(error).toBeUndefined();
      expect(value.CORS_ORIGIN).toBe('http://localhost:3000 , https://eco-metrics.earth');
    });

    it('should reject a list containing a non-URI entry', () => {
      const { error } = validate({ CORS_ORIGIN: 'http://localhost:3000,not-a-url' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('CORS_ORIGIN');
    });

    it('should reject a wildcard entry and point the operator to CORS_ORIGIN_PATTERN', () => {
      const { error } = validate({ CORS_ORIGIN: 'https://*.vercel.app' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('CORS_ORIGIN_PATTERN');
    });

    it('should reject a trailing comma', () => {
      const { error } = validate({ CORS_ORIGIN: 'http://localhost:3000,' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('CORS_ORIGIN');
    });

    it('should reject doubled commas', () => {
      const { error } = validate({
        CORS_ORIGIN: 'http://localhost:3000,,https://eco-metrics.earth',
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('CORS_ORIGIN');
    });

    it('should reject an empty string', () => {
      const { error } = validate({ CORS_ORIGIN: '' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('CORS_ORIGIN');
    });

    it('should default to http://localhost:3000 when absent', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.CORS_ORIGIN).toBe('http://localhost:3000');
    });
  });

  describe('CORS_ORIGIN_PATTERN', () => {
    it('should accept an anchored, compiling pattern', () => {
      const { error, value } = validate({
        CORS_ORIGIN_PATTERN: '^https://eco-metrics-earth-[a-z0-9-]+\\.vercel\\.app$',
      });
      expect(error).toBeUndefined();
      expect(value.CORS_ORIGIN_PATTERN).toBe(
        '^https://eco-metrics-earth-[a-z0-9-]+\\.vercel\\.app$',
      );
    });

    it('should reject an unanchored pattern missing the start anchor', () => {
      const { error } = validate({
        CORS_ORIGIN_PATTERN: 'https://eco-metrics-earth-[a-z0-9-]+\\.vercel\\.app$',
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('must start with "^"');
    });

    it('should reject an unanchored pattern missing the end anchor', () => {
      const { error } = validate({
        CORS_ORIGIN_PATTERN: '^https://eco-metrics-earth-[a-z0-9-]+\\.vercel\\.app',
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('must end with "$"');
    });

    it('should reject a non-compiling pattern', () => {
      const { error } = validate({
        CORS_ORIGIN_PATTERN: '^https://([unbalanced\\.vercel\\.app$',
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('valid regular expression');
    });

    it('should accept an empty pattern', () => {
      const { error, value } = validate({ CORS_ORIGIN_PATTERN: '' });
      expect(error).toBeUndefined();
      expect(value.CORS_ORIGIN_PATTERN).toBe('');
    });

    it('should accept an absent pattern', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.CORS_ORIGIN_PATTERN).toBeUndefined();
    });
  });

  describe('OWID_GRAPHER_BASE_URL', () => {
    it('should default to https://ourworldindata.org/grapher when absent', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.OWID_GRAPHER_BASE_URL).toBe('https://ourworldindata.org/grapher');
    });

    it('should accept a valid custom base URL without trailing slash', () => {
      const { error, value } = validate({
        OWID_GRAPHER_BASE_URL: 'https://owid.example.com/grapher',
      });
      expect(error).toBeUndefined();
      expect(value.OWID_GRAPHER_BASE_URL).toBe('https://owid.example.com/grapher');
    });

    it('should reject a non-URI value', () => {
      const { error } = validate({ OWID_GRAPHER_BASE_URL: 'not-a-url' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('OWID_GRAPHER_BASE_URL');
    });

    it('should reject a trailing slash and explain the broken URL consequence', () => {
      const { error } = validate({ OWID_GRAPHER_BASE_URL: 'https://ourworldindata.org/grapher/' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('trailing slash');
      expect(error?.message).toContain('//path');
    });
  });

  describe('OWID_API_BASE_URL', () => {
    it('should default to https://api.ourworldindata.org/v1 when absent', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.OWID_API_BASE_URL).toBe('https://api.ourworldindata.org/v1');
    });

    it('should reject a trailing slash', () => {
      const { error } = validate({ OWID_API_BASE_URL: 'https://api.ourworldindata.org/v1/' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('OWID_API_BASE_URL');
      expect(error?.message).toContain('trailing slash');
    });
  });

  describe('OWID_HTTP_TIMEOUT_MS', () => {
    it('should default to 10000 when absent', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.OWID_HTTP_TIMEOUT_MS).toBe(10000);
    });

    it('should accept a valid custom value', () => {
      const { error, value } = validate({ OWID_HTTP_TIMEOUT_MS: 30000 });
      expect(error).toBeUndefined();
      expect(value.OWID_HTTP_TIMEOUT_MS).toBe(30000);
    });

    it('should reject a value below the lower bound', () => {
      const { error } = validate({ OWID_HTTP_TIMEOUT_MS: 999 });
      expect(error).toBeDefined();
      expect(error?.message).toContain('OWID_HTTP_TIMEOUT_MS');
    });

    it('should reject a value above the upper bound', () => {
      const { error } = validate({ OWID_HTTP_TIMEOUT_MS: 60001 });
      expect(error).toBeDefined();
      expect(error?.message).toContain('OWID_HTTP_TIMEOUT_MS');
    });
  });

  describe('Copernicus Climate Pulse and NOAA LSA settings', () => {
    it('should apply the defaults when nothing is set', () => {
      const { error, value } = validate({});

      expect(error).toBeUndefined();
      expect(value.COPERNICUS_CLIMATE_PULSE_BASE_URL).toBe(
        'https://sites.ecmwf.int/data/climatepulse/data/series',
      );
      expect(value.COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS).toBe(21600);
      expect(value.NOAA_LSA_BASE_URL).toBe(
        'https://www.star.nesdis.noaa.gov/socd/lsa/SeaLevelRise/slr',
      );
      expect(value.NOAA_LSA_CACHE_TTL_SECONDS).toBe(604800);
    });

    it.each(['COPERNICUS_CLIMATE_PULSE_BASE_URL', 'NOAA_LSA_BASE_URL'])(
      'should reject a trailing slash in %s with the shared message',
      (name) => {
        const { error } = validate({ [name]: 'https://example.com/series/' });

        expect(error?.message).toContain(name);
        expect(error?.message).toContain('must not end with a trailing slash');
      },
    );

    it.each(['COPERNICUS_CLIMATE_PULSE_BASE_URL', 'NOAA_LSA_BASE_URL'])(
      'should reject a value that is not a URI in %s',
      (name) => {
        expect(validate({ [name]: 'not-a-url' }).error?.message).toContain(name);
      },
    );

    it.each([
      ['COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS', 10],
      ['COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS', 86401],
      ['NOAA_LSA_CACHE_TTL_SECONDS', 60],
      ['NOAA_LSA_CACHE_TTL_SECONDS', 2592001],
    ])('should reject %s = %d as out of bounds', (name, ttl) => {
      expect(validate({ [name]: ttl }).error?.message).toContain(name);
    });

    it.each([
      ['COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS', 60],
      ['COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS', 86400],
      ['NOAA_LSA_CACHE_TTL_SECONDS', 3600],
      ['NOAA_LSA_CACHE_TTL_SECONDS', 2592000],
    ])('should accept %s = %d at the bound', (name, ttl) => {
      expect(validate({ [name]: ttl }).error).toBeUndefined();
    });
  });

  describe('GBIF and World Bank settings', () => {
    it('should apply the defaults when nothing is set', () => {
      const { error, value } = validate({});

      expect(error).toBeUndefined();
      expect(value.GBIF_BASE_URL).toBe('https://api.gbif.org/v1');
      expect(value.GBIF_CACHE_TTL_SECONDS).toBe(86400);
      expect(value.WORLD_BANK_BASE_URL).toBe('https://api.worldbank.org/v2');
      expect(value.WORLD_BANK_CACHE_TTL_SECONDS).toBe(604800);
    });

    it.each(['GBIF_BASE_URL', 'WORLD_BANK_BASE_URL'])(
      'should reject a trailing slash in %s with the shared message',
      (name) => {
        const { error } = validate({ [name]: 'https://example.com/v1/' });

        expect(error?.message).toContain(name);
        expect(error?.message).toContain('must not end with a trailing slash');
      },
    );

    it.each(['GBIF_BASE_URL', 'WORLD_BANK_BASE_URL'])(
      'should reject a value that is not a URI in %s',
      (name) => {
        expect(validate({ [name]: 'not-a-url' }).error?.message).toContain(name);
      },
    );

    it.each([
      ['GBIF_CACHE_TTL_SECONDS', 60],
      ['GBIF_CACHE_TTL_SECONDS', 604801],
      ['WORLD_BANK_CACHE_TTL_SECONDS', 60],
      ['WORLD_BANK_CACHE_TTL_SECONDS', 2592001],
    ])('should reject %s = %d as out of bounds', (name, ttl) => {
      expect(validate({ [name]: ttl }).error?.message).toContain(name);
    });

    it.each([
      ['GBIF_CACHE_TTL_SECONDS', 3600],
      ['GBIF_CACHE_TTL_SECONDS', 604800],
      ['WORLD_BANK_CACHE_TTL_SECONDS', 3600],
      ['WORLD_BANK_CACHE_TTL_SECONDS', 2592000],
    ])('should accept %s = %d at the bound', (name, ttl) => {
      expect(validate({ [name]: ttl }).error).toBeUndefined();
    });
  });

  describe('WGMS and NSIDC settings', () => {
    it('should apply the defaults when nothing is set', () => {
      const { error, value } = validate({});

      expect(error).toBeUndefined();
      expect(value.WGMS_BASE_URL).toBe('https://wgms.ch/data/faq');
      expect(value.WGMS_CACHE_TTL_SECONDS).toBe(604800);
      expect(value.NSIDC_BASE_URL).toBe('https://noaadata.apps.nsidc.org/NOAA/G02135');
      expect(value.NSIDC_CACHE_TTL_SECONDS).toBe(21600);
    });

    it.each(['WGMS_BASE_URL', 'NSIDC_BASE_URL'])(
      'should reject a trailing slash in %s with the shared message',
      (name) => {
        const { error } = validate({ [name]: 'https://example.com/data/' });

        expect(error?.message).toContain(name);
        expect(error?.message).toContain('must not end with a trailing slash');
      },
    );

    it.each(['WGMS_BASE_URL', 'NSIDC_BASE_URL'])(
      'should reject a value that is not a URI in %s',
      (name) => {
        expect(validate({ [name]: 'not-a-url' }).error?.message).toContain(name);
      },
    );

    it.each([
      ['WGMS_CACHE_TTL_SECONDS', 60],
      ['WGMS_CACHE_TTL_SECONDS', 2592001],
      ['NSIDC_CACHE_TTL_SECONDS', 60],
      ['NSIDC_CACHE_TTL_SECONDS', 604801],
    ])('should reject %s = %d as out of bounds', (name, ttl) => {
      expect(validate({ [name]: ttl }).error?.message).toContain(name);
    });

    it.each([
      ['WGMS_CACHE_TTL_SECONDS', 3600],
      ['WGMS_CACHE_TTL_SECONDS', 2592000],
      ['NSIDC_CACHE_TTL_SECONDS', 3600],
      ['NSIDC_CACHE_TTL_SECONDS', 604800],
    ])('should accept %s = %d at the bound', (name, ttl) => {
      expect(validate({ [name]: ttl }).error).toBeUndefined();
    });
  });

  describe('OWID_CACHE_TTL_SECONDS', () => {
    it('should default to 86400 when absent', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.OWID_CACHE_TTL_SECONDS).toBe(86400);
    });

    it('should accept a valid custom value', () => {
      const { error, value } = validate({ OWID_CACHE_TTL_SECONDS: 3600 });
      expect(error).toBeUndefined();
      expect(value.OWID_CACHE_TTL_SECONDS).toBe(3600);
    });

    it('should reject a value below the lower bound', () => {
      const { error } = validate({ OWID_CACHE_TTL_SECONDS: 59 });
      expect(error).toBeDefined();
      expect(error?.message).toContain('OWID_CACHE_TTL_SECONDS');
    });

    it('should reject a value above the upper bound', () => {
      const { error } = validate({ OWID_CACHE_TTL_SECONDS: 604801 });
      expect(error).toBeDefined();
      expect(error?.message).toContain('OWID_CACHE_TTL_SECONDS');
    });
  });

  describe('TRUST_PROXY_HOPS', () => {
    it('should default to 0 when absent', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.TRUST_PROXY_HOPS).toBe(0);
    });

    it('should accept the string "1" and convert it to the number 1', () => {
      const { error, value } = validate({ TRUST_PROXY_HOPS: '1' });
      expect(error).toBeUndefined();
      expect(value.TRUST_PROXY_HOPS).toBe(1);
    });

    it.each(['-1', '1.5', 'abc', 'true'])('should reject %s', (input) => {
      const { error } = validate({ TRUST_PROXY_HOPS: input });
      expect(error).toBeDefined();
      expect(error?.message).toContain('TRUST_PROXY_HOPS');
    });
  });

  describe('SWAGGER_ENABLED', () => {
    it('should accept true outside production', () => {
      expect(validate({ NODE_ENV: 'development', SWAGGER_ENABLED: 'true' }).error).toBeUndefined();
    });

    it('should accept false in production', () => {
      const { error } = validate({
        NODE_ENV: 'production',
        INTERNAL_API_KEY: 'k'.repeat(32),
        SWAGGER_ENABLED: 'false',
      });
      expect(error).toBeUndefined();
    });

    it('should reject true in production naming the variable', () => {
      const { error } = validate({
        NODE_ENV: 'production',
        INTERNAL_API_KEY: 'k'.repeat(32),
        SWAGGER_ENABLED: 'true',
      });
      expect(error).toBeDefined();
      expect(error?.message).toContain('SWAGGER_ENABLED');
      expect(error?.message).not.toContain('[true]');
    });
  });

  describe('INTERNAL_API_KEY', () => {
    it('should accept an unset key', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.INTERNAL_API_KEY).toBeUndefined();
    });

    it('should accept an empty key', () => {
      const { error } = validate({ INTERNAL_API_KEY: '' });
      expect(error).toBeUndefined();
    });

    it('should reject a 31-character key without echoing the value', () => {
      const shortKey = 'k'.repeat(31);
      const { error } = validate({ INTERNAL_API_KEY: shortKey });
      expect(error).toBeDefined();
      expect(error?.message).toContain('INTERNAL_API_KEY');
      expect(error?.message).not.toContain(shortKey);
    });

    it('should accept a 32-character key', () => {
      const { error, value } = validate({ INTERNAL_API_KEY: 'k'.repeat(32) });
      expect(error).toBeUndefined();
      expect(value.INTERNAL_API_KEY).toBe('k'.repeat(32));
    });

    describe.each(['development', 'test'])('when NODE_ENV is %s', (nodeEnv) => {
      it('should not require the key', () => {
        const { error } = validate({ NODE_ENV: nodeEnv });
        expect(error).toBeUndefined();
      });
    });

    describe('when NODE_ENV is production', () => {
      it('should reject an unset key naming the variable', () => {
        const { error } = validate({ NODE_ENV: 'production' });
        expect(error).toBeDefined();
        expect(error?.message).toContain('INTERNAL_API_KEY');
      });

      it('should reject an empty key naming the variable', () => {
        const { error } = validate({ NODE_ENV: 'production', INTERNAL_API_KEY: '' });
        expect(error).toBeDefined();
        expect(error?.message).toContain('INTERNAL_API_KEY');
      });

      it('should reject a whitespace-only key', () => {
        const { error } = validate({ NODE_ENV: 'production', INTERNAL_API_KEY: ' '.repeat(40) });
        expect(error).toBeDefined();
        expect(error?.message).toContain('INTERNAL_API_KEY');
      });

      it('should accept a key with a trailing newline and trim it', () => {
        const key = 'k'.repeat(64);
        const { error, value } = validate({ NODE_ENV: 'production', INTERNAL_API_KEY: `${key}\n` });
        expect(error).toBeUndefined();
        expect(value.INTERNAL_API_KEY).toBe(key);
      });

      it('should reject a 31-character key without echoing the value', () => {
        const shortKey = 'k'.repeat(31);
        const { error } = validate({ NODE_ENV: 'production', INTERNAL_API_KEY: shortKey });
        expect(error).toBeDefined();
        expect(error?.message).toContain('INTERNAL_API_KEY');
        expect(error?.message).not.toContain(shortKey);
      });

      it('should accept a 32-character key', () => {
        const { error } = validate({ NODE_ENV: 'production', INTERNAL_API_KEY: 'k'.repeat(32) });
        expect(error).toBeUndefined();
      });
    });
  });

  describe('SNAPSHOT_BUCKET and SNAPSHOT_PREFIX', () => {
    it('should accept both unset', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.SNAPSHOT_BUCKET).toBeUndefined();
      expect(value.SNAPSHOT_PREFIX).toBeUndefined();
    });

    it('should accept an empty bucket without a prefix', () => {
      const { error } = validate({ SNAPSHOT_BUCKET: '' });
      expect(error).toBeUndefined();
    });

    it('should accept an empty bucket with an empty prefix', () => {
      const { error } = validate({ SNAPSHOT_BUCKET: '', SNAPSHOT_PREFIX: '' });
      expect(error).toBeUndefined();
    });

    it('should accept a bucket with a kebab-case prefix', () => {
      const { error, value } = validate({
        SNAPSHOT_BUCKET: 'my-bucket',
        SNAPSHOT_PREFIX: 'production',
      });
      expect(error).toBeUndefined();
      expect(value.SNAPSHOT_BUCKET).toBe('my-bucket');
      expect(value.SNAPSHOT_PREFIX).toBe('production');
    });

    it('should fail fast naming SNAPSHOT_PREFIX when the bucket has no prefix', () => {
      const { error } = validate({ SNAPSHOT_BUCKET: 'my-bucket' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('SNAPSHOT_PREFIX');
    });

    it('should fail naming SNAPSHOT_PREFIX when the bucket has an empty prefix', () => {
      const { error } = validate({ SNAPSHOT_BUCKET: 'my-bucket', SNAPSHOT_PREFIX: '' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('SNAPSHOT_PREFIX');
    });

    it.each(['Bad Bucket!', 'UPPER', 'a', '-leading-dash', 'trailing-dash-', 'x'.repeat(64)])(
      'should reject the bucket name %s',
      (bucket) => {
        const { error } = validate({ SNAPSHOT_BUCKET: bucket, SNAPSHOT_PREFIX: 'production' });
        expect(error).toBeDefined();
        expect(error?.message).toContain('SNAPSHOT_BUCKET');
      },
    );

    it.each(['Prod/Env', 'Production', 'a_b', '-a', 'a--b'])(
      'should reject the prefix %s',
      (prefix) => {
        const { error } = validate({ SNAPSHOT_BUCKET: 'my-bucket', SNAPSHOT_PREFIX: prefix });
        expect(error).toBeDefined();
        expect(error?.message).toContain('SNAPSHOT_PREFIX');
      },
    );

    it('should reject an invalid prefix even when the bucket is unset', () => {
      const { error } = validate({ SNAPSHOT_PREFIX: 'Prod/Env' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('SNAPSHOT_PREFIX');
    });
  });

  describe('LOG_LEVEL', () => {
    it('should leave LOG_LEVEL undefined when unset (the default is applied by AppConfigService)', () => {
      const { error, value } = validate({});
      expect(error).toBeUndefined();
      expect(value.LOG_LEVEL).toBeUndefined();
    });

    it.each(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])(
      'should accept %s',
      (level) => {
        const { error, value } = validate({ LOG_LEVEL: level });
        expect(error).toBeUndefined();
        expect(value.LOG_LEVEL).toBe(level);
      },
    );

    it('should reject an unknown level with a message naming LOG_LEVEL', () => {
      const { error } = validate({ LOG_LEVEL: 'verbose' });
      expect(error).toBeDefined();
      expect(error?.message).toContain('LOG_LEVEL');
    });
  });

  describe('Sentry settings', () => {
    it('should accept unset values', () => {
      expect(validate({}).error).toBeUndefined();
    });

    it('should accept all three empty', () => {
      const { error } = validate({ SENTRY_DSN: '', SENTRY_ENVIRONMENT: '', SENTRY_RELEASE: '' });
      expect(error).toBeUndefined();
    });

    it('should accept a complete valid configuration', () => {
      const { error } = validate({
        SENTRY_DSN: 'https://key@o1.ingest.de.sentry.io/42',
        SENTRY_ENVIRONMENT: 'development',
        SENTRY_RELEASE: 'a'.repeat(40),
      });
      expect(error).toBeUndefined();
    });

    it.each(['not a url', 'http://key@o1.ingest.de.sentry.io/42'])(
      'should reject SENTRY_DSN %s with a message naming SENTRY_DSN',
      (dsn) => {
        const { error } = validate({ SENTRY_DSN: dsn });
        expect(error).toBeDefined();
        expect(error?.message).toContain('SENTRY_DSN');
      },
    );

    it.each(['Not Kebab', 'UPPER', 'trailing-'])(
      'should reject SENTRY_ENVIRONMENT %s with a message naming SENTRY_ENVIRONMENT',
      (environment) => {
        const { error } = validate({ SENTRY_ENVIRONMENT: environment });
        expect(error).toBeDefined();
        expect(error?.message).toContain('SENTRY_ENVIRONMENT');
      },
    );

    it.each(['has space', 'a'.repeat(201)])(
      'should reject an invalid SENTRY_RELEASE with a message naming SENTRY_RELEASE',
      (release) => {
        const { error } = validate({ SENTRY_RELEASE: release });
        expect(error).toBeDefined();
        expect(error?.message).toContain('SENTRY_RELEASE');
      },
    );
  });

  describe('GCP_PROJECT_ID', () => {
    it('should accept a valid project id', () => {
      const { error, value } = validate({ GCP_PROJECT_ID: 'my-project' });
      expect(error).toBeUndefined();
      expect(value.GCP_PROJECT_ID).toBe('my-project');
    });

    it('should accept an unset or empty value', () => {
      expect(validate({}).error).toBeUndefined();
      expect(validate({ GCP_PROJECT_ID: '' }).error).toBeUndefined();
    });

    it.each(['Not A Project', 'Upper-Case1', '1starts-with-digit', 'short', 'ends-with-hyphen-'])(
      'should reject %s with a message naming GCP_PROJECT_ID',
      (projectId) => {
        const { error } = validate({ GCP_PROJECT_ID: projectId });
        expect(error).toBeDefined();
        expect(error?.message).toContain('GCP_PROJECT_ID');
      },
    );
  });
});

/**
 * Throttling environment shared by the E2E server wrapper (`run-dev-servers.ts`) and
 * `rate-limit.spec.ts`.
 *
 * The key is NOT a secret: it only exists for the locally spawned E2E API and web servers,
 * so it is committed on purpose. It must be at least 32 characters (API Joi contract).
 */
export const E2E_INTERNAL_API_KEY = 'e2e-non-secret-internal-api-key-0123456789';

/** Headers for E2E calls made straight to the API: every route but `GET /health` needs the key. */
export function apiHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return { 'X-Internal-Api-Key': E2E_INTERNAL_API_KEY, ...extra };
}

/** One trusted proxy hop: the rightmost X-Forwarded-For entry identifies the client. */
export const E2E_TRUST_PROXY_HOPS = '1';

/**
 * Local stand-in for the data providers (Our World in Data, Copernicus Climate Pulse, the NOAA
 * Laboratory for Satellite Altimetry, WGMS, NSIDC, FAOSTAT, the World Bank and GBIF), so E2E never reaches a live provider. One fixture server
 * answers all of them on one port; the API is started with these base URLs (see
 * `run-dev-servers.ts`).
 */
export const E2E_OWID_FIXTURE_PORT = 3999;
export const E2E_OWID_GRAPHER_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/grapher`;
export const E2E_OWID_API_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/v1`;
export const E2E_COPERNICUS_CLIMATE_PULSE_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/copernicus`;
export const E2E_NOAA_LSA_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/noaa-lsa`;
export const E2E_WGMS_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/wgms`;
export const E2E_FAOSTAT_BULK_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/faostat`;
export const E2E_NSIDC_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/nsidc`;
export const E2E_WORLD_BANK_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/world-bank`;
export const E2E_GBIF_BASE_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/gbif`;
export const E2E_OWID_FIXTURE_READY_URL = `http://localhost:${E2E_OWID_FIXTURE_PORT}/`;

/**
 * Sentry stays disabled in E2E: an empty DSN beats any DSN a developer's local `.env` defines
 * (an inherited variable is never overridden by Next's env files), so no E2E run sends events.
 */
export const E2E_API_SENTRY_ENV = { SENTRY_DSN: '' } as const;
export const E2E_WEB_SENTRY_ENV = { NEXT_PUBLIC_SENTRY_DSN: '' } as const;

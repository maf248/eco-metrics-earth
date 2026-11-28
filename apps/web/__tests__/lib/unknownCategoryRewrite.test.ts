import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match';
import { matchHas } from 'next/dist/shared/lib/router/utils/prepare-destination';

import { buildUnknownCategoryRewrite } from '@/lib/unknownCategoryRewrite';
import { ECO_CATEGORIES } from '@eco-metrics/shared';

const SLUGS = Object.values(ECO_CATEGORIES);
const rewrite = buildUnknownCategoryRewrite(SLUGS);

// Compiled by Next's own path matcher, on `next/dist/compiled/path-to-regexp` (as for a rewrite).
const matchSource = getPathMatch(rewrite.source, { strict: true });
const matches = (path: string): boolean => matchSource(path) !== false;

describe('buildUnknownCategoryRewrite', () => {
  it('should apply to document requests only by requiring no rsc header', () => {
    expect(rewrite.missing).toEqual([{ type: 'header', key: 'rsc' }]);
  });

  // `matchHas` is how Next evaluates `has` / `missing`: a falsy result means the rewrite is skipped.
  it.each([
    ['skip an RSC request', { rsc: '1' }, false],
    ['rewrite a document request', {}, true],
  ])('should %s', (_label, headers, applies) => {
    const request = { headers } as unknown as Parameters<typeof matchHas>[0];
    expect(Boolean(matchHas(request, {}, [], rewrite.missing))).toBe(applies);
  });

  it('should keep the destination of the complete not-found page', () => {
    expect(rewrite.destination).toBe('/not-found/unknown-category/');
  });

  it.each(['/unknown-category/', '/foo/'])('should match the unknown slug %s', (path) => {
    expect(matches(path)).toBe(true);
  });

  it('should not match any known category slug', () => {
    for (const slug of SLUGS) {
      expect(matches(`/${slug}/`)).toBe(false);
    }
  });

  it('should not match a percent-encoded slug', () => {
    expect(matches('/%63o2-emissions/')).toBe(false);
  });

  // On Vercel the RSC request of a live category is routed as `/<slug>.rsc`, which the pattern
  // matches. That is why the `missing` header guard is required: without it, this path would be
  // rewritten to the 404 page and client navigation would fall back to a document load.
  it('should match the Vercel RSC path of a category, which the header guard must exclude', () => {
    expect(matches('/co2-emissions.rsc/')).toBe(true);
  });
});

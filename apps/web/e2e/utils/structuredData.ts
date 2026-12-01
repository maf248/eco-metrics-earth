/** The JSON of every JSON-LD block of a raw HTML whose top-level `@type` is the given one. */
export function structuredDataBlocks(html: string, type: string): string[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, json]) => json)
    .filter((json) => (JSON.parse(json) as Record<string, unknown>)['@type'] === type);
}

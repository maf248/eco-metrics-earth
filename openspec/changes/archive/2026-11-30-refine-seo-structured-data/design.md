# Design

## License

`licenseUrl` returns `undefined` for a name that is not Creative Commons, so a name can no longer reach the output. `assembleDataset` joins the URLs of the providers with the `license` of each `isBasedOn` source and removes duplicates. Origins normalize a Creative Commons name to its deed, so producers that link their own terms page for the same license do not repeat it. NOAA LSA keeps a URL because its origin declares one.

Listing several licenses on one page is what the builder already did for providers. Declaring only the provider's license would state a wider permission than the producer gives.

## Sources

`buildOriginWork` and `buildProviderWork` replace four private copies of the same helper. The provider is listed once per dataset it publishes when the payload names it, and once by its own name otherwise (endangered species, Copernicus Climate Pulse).

## Entities

`buildPublisherReference` names the site with the `@id` of the home's `Organization` plus its name and URL, because a search engine reads each page on its own. The `DataCatalog` nests no `Dataset`: a nested one is validated as an item of the page.

The breadcrumb is rendered even when no section has data: it describes the page, not the data. It is a separate JSON-LD block rendered by the route, so the category components and their `Dataset` stay as they are. Placeholders are `noindex` and get none.

## Not included

- The URL of the exact Our World in Data chart in `isBasedOn`: it needs a new field in every API payload.
- `distribution` and pages per country: new features.

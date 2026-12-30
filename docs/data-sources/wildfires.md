# Wildfires

Tracks how much land burns each year by country, how the current year compares with earlier ones, what type of land burns and how much CO2 fires release. The producer is the Global Wildfire Information System (GWIS, a joint initiative of the Group on Earth Observations and the EU Copernicus programme), read through Our World in Data (OWID).

## Sources in use

The page is live and reads five OWID charts through the API module `wildfires` (four endpoints, one per section, each with its own snapshot):

| OWID chart                                                  | Endpoint       | Used for                                             | Years                          |
| ----------------------------------------------------------- | -------------- | ---------------------------------------------------- | ------------------------------ |
| `annual-area-burnt-by-wildfires`                            | `burned-area`  | Hectares burned per year by country                  | 2012 to the last complete year |
| `share-of-the-total-land-area-burnt-by-wildfires-each-year` | `burned-area`  | Share of the land of each country burned per year    | 2012 to the last complete year |
| `cumulative-area-burnt-by-wildfires-by-week`                | `year-to-date` | Hectares burned since January 1, week by week        | Latest year, against 2012 on   |
| `annual-burned-area-by-landcover`                           | `land-cover`   | Hectares burned in the world by type of land         | 2002 to the last complete year |
| `annual-carbon-dioxide-emissions`                           | `emissions`    | CO2 released by wildfires per year by country (GWIS) | 2003 to the last complete year |

- All are requested with `tab=chart` and short column names. On 30 Dec 2026 OWID announced the next update for 30 Jan 2027, except for the types of land, which it updates once a year (next: Dec 2027).
- **The indicator ids are resolved, not pinned.** Every update publishes a new version of the dataset with new indicator ids, so the API reads the current id of each column from `/grapher/<slug>.metadata.json` before asking for its metadata. A pinned id would keep answering with an old version.
- **A year is complete when OWID updated the data after it ended.** The latest year is partial until then: only `year-to-date` serves it.
- **Payload size** (measured on 30 Dec 2026, all 250 entities, JSON without compression): `burned-area` 50 KB, `year-to-date` 259 KB, `land-cover` 2 KB, `emissions` 50 KB. The weekly payload carries four curves per place (latest year, year before, lowest and highest of the earlier years) instead of one per year, which would be 880 KB.

## License evidence

Checked on 30 Dec 2026.

| Data                                   | License   | Evidence                                                                                                                                                                                  |
| -------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GWIS (area, weeks, types of land, CO2) | CC BY 4.0 | The GWIS [data license](https://gwis.jrc.ec.europa.eu/about-gwis/data-license) page, which OWID links in the metadata of these charts. It asks for credit and for changes to be indicated |
| Land area behind the share             | CC BY 4.0 | FAO, FAOSTAT Land Use, with the FAO terms of use (no endorsement implied)                                                                                                                 |
| OWID processing                        | CC BY 4.0 | OWID chart metadata                                                                                                                                                                       |

The GWIS page licenses the content owned by the EU and warns that third-party content may need separate permission, without naming any. The credit next to each chart names the producer, the dataset, the license and that the data is adapted. There are two datasets, each credited under the title OWID records: `Seasonal wildfire trends` (area, weeks, CO2) and `Global Yearly Burned Area by Land Cover Type`.

## Known limits

- **Satellites miss some fires:** small ones, and those under clouds or dense tree cover.
- **Not every fire is a wildfire:** planned burning and farm burning count when they are large enough to be seen.
- **Land that burns twice in a year counts twice.**
- **The types of land are a different measurement** (MODIS). Its world total for 2025 is 333 million hectares, against 265 million in the annual series, and by country the gap goes both ways. The page shows its shares, says that it is a different measurement and never compares the totals.
- **The CO2 is what fires release.** Later regrowth can offset part of it.
- **No share for some places:** those without a land area in the FAO data (for example, Aland Islands) have hectares and no share.
- **A rounded share can hide a small fire.** The payload rounds the share to two decimals; the page prints `< 0.01%` when the share is 0 and the hectares are not.

## Discarded series

| Series                                               | Reason                                                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Number of fires                                      | Counts depend on how detections are grouped into fires; hectares and share already answer the page's question |
| PM2.5 from wildfires                                 | Left out to keep the page short; air pollution has its own page                                               |
| Types of land by country                             | Its totals disagree with the annual series country by country, which would confuse on the same page           |
| One weekly curve per year                            | 880 KB of payload and 15 crossing lines; the range of the earlier years shows the same                        |
| Disasters (EM-DAT), drought (GDO), heat waves (ERA5) | Not commercial, or without figures by country                                                                 |

## Integration Notes

- `annual-area-burnt-by-wildfires` and the weekly chart agree: the last week of a complete year equals its annual total, and the sum of the countries equals the World.
- Tree cover loss caused by wildfire is a different measure from another producer: see `deforestation.md`. The two pages link to each other and never combine their figures.
- The deforestation page uses the felled forest icon; the burning tree belongs to this category.

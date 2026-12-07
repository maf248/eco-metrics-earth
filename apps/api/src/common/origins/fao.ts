import type { DataSourceOrigin } from '@eco-metrics/shared';

/**
 * Producer of the forest area values (FAO FRA 2025, licensed CC BY 4.0 under the FAO database
 * terms of use). The credit follows the format those terms prescribe; the access date is left
 * out because a static constant has none. The share chart also holds estimates from other
 * sources before 1990, which this site does not use: the citation says so, since an origin has
 * no description field.
 */
export const FAO_FRA_ORIGIN: DataSourceOrigin = {
  producer: 'Food and Agriculture Organization of the United Nations',
  title: 'Global Forest Resources Assessment 2025',
  url: 'https://www.fao.org/forest-resources-assessment/en',
  license: {
    name: 'CC BY 4.0',
    url: 'https://www.fao.org/contact-us/terms/db-terms-of-use/en',
  },
  notice:
    'FAO. 2025. Global Forest Resources Assessment 2025. ' +
    'https://www.fao.org/forest-resources-assessment/en. Licence: CC-BY-4.0.',
  citation:
    'Food and Agriculture Organization of the United Nations. 2025. Global Forest Resources ' +
    'Assessment 2025. Rome. The republished share-of-land series also holds estimates from other ' +
    'sources before 1990; this site uses only 1990 onwards.',
  disclaimer:
    'The FAO has not participated in, sponsored, approved or endorsed this use of its data.',
};

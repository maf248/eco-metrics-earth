import { useId } from 'react';

import { NavigationLink } from '@/components/NavigationLink';
import { getCategoryTitle } from '@/lib/categoryTitle';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import { isLiveCategory } from '@/lib/liveCategories';
import type { EcoCategory } from '@eco-metrics/shared';

interface RelatedCategoryLinksProps {
  /** The related categories with the short reason to follow each, in order. */
  links: readonly { category: EcoCategory; description: string }[];
}

/**
 * A short list of links to related categories at the end of a page. Server-renderable, with
 * trailing-slash hrefs and titles from `getCategoryTitle`; a category that is not live is left
 * out, and with none left nothing is rendered. It needs no data from the API, so it renders
 * whatever the state of the page's sections.
 */
export function RelatedCategoryLinks({ links }: Readonly<RelatedCategoryLinksProps>) {
  const headingId = useId();
  const live = links.filter(({ category }) => isLiveCategory(category));
  if (live.length === 0) {
    return null;
  }

  return (
    <nav aria-labelledby={headingId} className="mt-8" data-testid="related-category-links">
      <h2 id={headingId} className="mb-2 text-base font-semibold text-fg">
        Related topics
      </h2>
      <ul className="space-y-2 text-sm text-fg-body">
        {live.map(({ category, description }) => (
          <li key={category}>
            <NavigationLink href={`/${category}/`} className={LINK_CLASS_NAME}>
              {getCategoryTitle(category)}
            </NavigationLink>
            : {description}
          </li>
        ))}
      </ul>
    </nav>
  );
}

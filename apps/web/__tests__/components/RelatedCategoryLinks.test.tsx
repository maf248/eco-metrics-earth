import { render, screen } from '@testing-library/react';

import { PendingNavigationProvider } from '@/components/PendingNavigation';
import { RelatedCategoryLinks } from '@/components/RelatedCategoryLinks';

// A "coming soon" placeholder exists only as a test double: the skeleton record leaves out one
// category, so the placeholder behavior stays covered with every real category live.
jest.mock('@/lib/categorySkeletons', () => {
  const actual =
    jest.requireActual<typeof import('@/lib/categorySkeletons')>('@/lib/categorySkeletons');
  const { withoutCategory } = jest.requireActual<typeof import('../fixtures/withoutCategory')>(
    '../fixtures/withoutCategory',
  );
  return { ...actual, CATEGORY_SKELETONS: withoutCategory(actual.CATEGORY_SKELETONS) };
});

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const renderLinks = (links: React.ComponentProps<typeof RelatedCategoryLinks>['links']) =>
  render(
    <PendingNavigationProvider>
      <RelatedCategoryLinks links={links} />
    </PendingNavigationProvider>,
  );

describe('RelatedCategoryLinks', () => {
  it('should link live categories (Next adds the trailing slash)  and their titles', () => {
    renderLinks([
      { category: 'waste-recycling', description: 'municipal waste' },
      { category: 'ocean-health', description: 'the ocean' },
    ]);

    expect(screen.getByRole('link', { name: 'Waste & Recycling' })).toHaveAttribute(
      'href',
      '/waste-recycling',
    );
    expect(screen.getByRole('link', { name: 'Ocean Health' })).toHaveAttribute(
      'href',
      '/ocean-health',
    );
    expect(screen.getByRole('navigation', { name: 'Related topics' })).toBeInTheDocument();
  });

  it('should leave out a category that is not live', () => {
    renderLinks([
      { category: 'reforestation', description: 'planting' },
      { category: 'ocean-health', description: 'the ocean' },
    ]);

    expect(screen.queryByRole('link', { name: 'Reforestation' })).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('should render nothing when no category is live', () => {
    const { container } = renderLinks([{ category: 'reforestation', description: 'planting' }]);

    expect(container).toBeEmptyDOMElement();
  });
});

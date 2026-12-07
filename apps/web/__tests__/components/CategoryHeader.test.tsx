import { render, screen } from '@testing-library/react';

import { CategoryHeader } from '@/components/CategoryHeader';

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

describe('CategoryHeader', () => {
  it('should render the title of a category with live data and no placeholder text', () => {
    render(<CategoryHeader category="co2-emissions" />);

    expect(screen.getByRole('heading', { level: 1, name: 'CO2 Emissions' })).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/)).not.toBeInTheDocument();
  });

  it('should render the placeholder text of a category without live data', () => {
    render(<CategoryHeader category="reforestation" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Reforestation' })).toBeInTheDocument();
    expect(screen.getByText('Reforestation metrics — coming soon.')).toBeInTheDocument();
  });

  it('should show the title in the brand style, static and with no cursor', () => {
    render(<CategoryHeader category="co2-emissions" />);
    const title = screen.getByRole('heading', { level: 1 });

    expect(title).toHaveClass('font-mono', 'text-accent', 'text-4xl');
    expect(title).toHaveTextContent(/^CO2 Emissions$/);
    expect(title.querySelector('.typewriter-char, .typewriter-cursor')).toBeNull();
  });
});

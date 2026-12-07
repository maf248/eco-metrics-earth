import { render, screen } from '@testing-library/react';

import { CategoryDataSkeleton } from '@/components/CategoryDataSkeleton';

// Unlike CategoryDataSkeleton.test.tsx, the skeleton record is not mocked here: Reforestation is
// the category that test leaves out as its placeholder.
describe('CategoryDataSkeleton for reforestation', () => {
  it('should draw the explorer intro between the heading and the controls', () => {
    render(<CategoryDataSkeleton category="reforestation" />);

    const intro = screen.getByText(/How much forest regenerates naturally/);
    expect(intro.parentElement?.previousElementSibling).toHaveTextContent('Planted vs natural');
    expect(intro.parentElement?.nextElementSibling).toHaveClass('mt-4');
  });

  it('should keep every figure value on one line', () => {
    render(<CategoryDataSkeleton category="reforestation" />);

    ['6.78 vs 10.9 Mha', '25%'].forEach((text) => {
      expect(screen.getByText(text).closest('p')).toHaveClass('whitespace-nowrap');
    });
  });

  it('should draw one source line and one disclosure line instead of the credit paragraph', () => {
    render(<CategoryDataSkeleton category="reforestation" />);

    const source = screen.getByText(/Source: FAO, Global Forest/).closest('p');
    expect(source).toHaveTextContent('(CC-BY-4.0)');
    const disclosure = source?.nextElementSibling;
    expect(disclosure).toHaveTextContent('Citation and terms');
    expect(disclosure).toHaveClass('min-h-11');
    expect(screen.queryByText(/Figure cited from the source/)).toBeNull();
  });
});

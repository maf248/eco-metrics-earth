import { within } from '@testing-library/react';

import { renderPage, sectionOf } from './renderPlasticPage';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="column-chart-stub" />,
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-chart-stub" />,
}));
jest.mock('@/components/charts/ChoroplethMap', () => ({
  ChoroplethMap: () => <div data-testid="map-stub" />,
}));
jest.mock('@/components/charts/RenderWhenVisible', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('PlasticsUseSection', () => {
  it('should state the secondary share from the payload and offer no region selector', () => {
    renderPage();
    const section = sectionOf('Plastics use');

    expect(within(section).getByTestId('plastic-secondary-sentence')).toHaveTextContent(
      /29 Mt of the 460 Mt was made from recycled plastic, 6%/,
    );
    expect(within(section).queryByLabelText(/^Region/)).toBeNull();
  });

  it('should place the secondary share sentence after the chart and the use table', () => {
    renderPage();
    const section = sectionOf('Plastics use');
    const sentence = within(section).getByTestId('plastic-secondary-sentence');
    const table = within(section).getAllByRole('table', { hidden: true })[0];

    expect(table.compareDocumentPosition(sentence) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('should keep both data tables in collapsed disclosures, packaging first', () => {
    renderPage();
    const section = sectionOf('Plastics use');

    const disclosures = section.querySelectorAll('details');
    expect(disclosures).toHaveLength(2);
    disclosures.forEach((details) => expect(details).not.toHaveAttribute('open'));
    const applications = within(section).getAllByRole('table', { hidden: true })[1];
    expect(within(applications).getAllByRole('row', { hidden: true })[1]).toHaveTextContent(
      'Packaging',
    );
    expect(applications).toHaveTextContent('142.6');
  });
});

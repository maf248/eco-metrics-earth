import { screen, within } from '@testing-library/react';

import { renderPage } from './renderPlasticPage';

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

describe('PlasticMethodologyNote', () => {
  const FLOATING = /3\.2\sMt/;

  it('should carry the Kaandorp et al. figure in the note and nowhere else', () => {
    renderPage();
    const note = screen.getByTestId('plastic-methodology');

    expect(within(note).getByTestId('plastic-methodology-ocean')).toHaveTextContent(FLOATING);
    expect(note).toHaveTextContent('Kaandorp');
    expect(note).toHaveTextContent('model estimates for 15 regions');
    expect(note).toHaveTextContent('The latest year is 2019');
    expect(note.textContent?.match(FLOATING)).toHaveLength(1);
    expect(document.body.textContent?.match(FLOATING)).toHaveLength(1);
    expect(screen.getAllByText(/Kaandorp/)).toHaveLength(2);
    expect(within(note).getByRole('link', { name: 'all data sources' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/data-sources\/?$/),
    );
  });

  it('should leave out the ocean sentence and keep the rest without the leakage payload', () => {
    renderPage({ leakage: { kind: 'failed' } });
    const note = screen.getByTestId('plastic-methodology');

    expect(screen.queryByTestId('plastic-methodology-ocean')).toBeNull();
    expect(note).toHaveTextContent('model estimates, not measurements');
    expect(note).not.toHaveTextContent(/\d+ regions|latest year/);
    expect(within(note).getByRole('link', { name: 'all data sources' })).toBeInTheDocument();
  });
});

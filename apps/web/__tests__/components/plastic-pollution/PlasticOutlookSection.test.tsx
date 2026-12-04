import { fireEvent, within } from '@testing-library/react';

import { renderPage, sectionOf, OUTLOOK_SECTION } from './renderPlasticPage';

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

describe('PlasticOutlookSection', () => {
  it('should default to Leaked to nature with the 2060 values 44.2, 20.1 and 6.4 Mt', () => {
    renderPage();
    const section = sectionOf(OUTLOOK_SECTION);

    expect(within(section).getByRole('radio', { name: 'Leaked to nature' })).toBeChecked();
    expect(within(section).getByTestId('plastic-outlook-sentence')).toHaveTextContent(
      /44\.2.*20\.1.*6\.4/,
    );
    expect(within(section).getByTestId('plastic-outlook-note')).toHaveTextContent('22.08');
    expect(within(section).getByTestId('plastic-outlook-note')).toHaveTextContent(
      /by 0\.0\d%, a model artifact/,
    );
  });

  it('should follow Plastic waste in the sentence and the table, and say which growth', () => {
    renderPage();
    const section = sectionOf(OUTLOOK_SECTION);

    fireEvent.click(within(section).getByRole('radio', { name: 'Waste' }));

    const sentence = within(section).getByTestId('plastic-outlook-sentence');
    expect(sentence).toHaveTextContent(/1,014\.1.*836\.7.*679\.5/);
    expect(sentence).toHaveTextContent(
      'from 460 Mt in 2019 to 1,231 Mt in 2060, about 2.7 times as much',
    );
    expect(
      within(section).getByRole('table', { hidden: true, name: /^Plastic waste/ }),
    ).toBeInTheDocument();
  });

  it('should be world only, with no region selector', () => {
    renderPage();
    const section = sectionOf(OUTLOOK_SECTION);

    expect(within(section).queryByRole('combobox')).toBeNull();
    expect(within(section).getByTestId('plastic-outlook-world-only')).toHaveTextContent(
      'for the world only',
    );
  });
});

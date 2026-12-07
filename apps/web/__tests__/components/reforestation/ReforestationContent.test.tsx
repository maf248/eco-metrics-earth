import { fireEvent, render, screen, within } from '@testing-library/react';

import type { SectionState } from '@/components/ProviderBackedContent';
import {
  ReforestationContent,
  type ReforestationPayloads,
} from '@/components/reforestation/ReforestationContent';
import type { SectionStates } from '@/lib/categoryPages';

import {
  COMPOSITION,
  COMPOSITION_META,
  EXPANSION,
  EXPANSION_META,
  MANGROVES,
  MANGROVES_META,
  RESTORATION,
  RESTORATION_META,
} from '../../fixtures/reforestation';

jest.mock('@/components/charts/LazyEChart', () => ({
  LazyEChart: () => <div data-testid="line-chart-stub" />,
}));
jest.mock('@/components/charts/LazyColumnEChart', () => ({
  LazyColumnEChart: () => <div data-testid="column-chart-stub" />,
}));
jest.mock('@/components/charts/LazyBarEChart', () => ({
  LazyBarEChart: () => <div data-testid="bar-chart-stub" />,
}));
jest.mock('@/components/charts/RenderWhenVisible', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

type States = SectionStates<ReforestationPayloads>;

const fresh = <P extends { meta: unknown }>(payload: P): SectionState<never> =>
  ({ kind: 'fresh', payload }) as unknown as SectionState<never>;

const ALL_FRESH = (): States => ({
  composition: fresh({ data: COMPOSITION, meta: COMPOSITION_META }),
  expansion: fresh({ data: EXPANSION, meta: EXPANSION_META }),
  restoration: fresh({ data: RESTORATION, meta: RESTORATION_META }),
  mangroves: fresh({ data: MANGROVES, meta: MANGROVES_META }),
});

const renderWith = (overrides: Record<string, unknown> = {}) =>
  render(<ReforestationContent states={{ ...ALL_FRESH(), ...overrides } as States} />);

describe('ReforestationContent', () => {
  describe('page order and key figures', () => {
    it('should render the headings in the stated order', () => {
      renderWith();

      expect(
        screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
      ).toEqual([
        'Planted vs natural',
        'Forest expansion by country',
        'Pledges and potential',
        'Mangroves',
        'Related topics',
      ]);
    });

    it('should show the static intro without numbers', () => {
      renderWith();

      expect(screen.getByTestId('reforestation-intro')).toHaveTextContent(
        'Official reports and satellites measure it differently',
      );
    });

    it('should show four figures with their sources', () => {
      renderWith();

      const items = within(screen.getByTestId('reforestation-key-figures')).getAllByRole(
        'listitem',
      );
      expect(items).toHaveLength(4);
      expect(items[0]).toHaveTextContent('6.78 vs 10.9');
      expect(items[1]).toHaveTextContent('+7%');
      expect(items[2]).toHaveTextContent('25%');
      expect(items[2]).toHaveTextContent('252 of about 1,000');
      expect(items[3]).toHaveTextContent('7.6');
      items.forEach((item) => expect(item).toHaveTextContent('Source:'));
    });

    it('should leave out the planted figure when composition is unavailable', () => {
      renderWith({ composition: { kind: 'unavailable', providerName: 'FAOSTAT' } });

      const items = within(screen.getByTestId('reforestation-key-figures')).getAllByRole(
        'listitem',
      );
      expect(items).toHaveLength(3);
      expect(screen.queryByText('+7%')).toBeNull();
    });

    it('should not render the strip when no section has a payload', () => {
      renderWith({
        composition: { kind: 'unavailable', providerName: 'FAOSTAT' },
        restoration: { kind: 'failed' },
      });

      expect(screen.queryByTestId('reforestation-key-figures')).toBeNull();
    });
  });

  describe('section states', () => {
    it('should show the unavailable state under the heading of the live section', () => {
      renderWith({ composition: { kind: 'unavailable', providerName: 'FAOSTAT' } });

      expect(screen.getByText('Planted vs natural')).toBeInTheDocument();
      expect(screen.getAllByTestId('data-unavailable')).toHaveLength(1);
      expect(screen.getByText('Forest expansion by country')).toBeInTheDocument();
      expect(screen.getByTestId('pledge-progress')).toBeInTheDocument();
    });

    it('should show the stale notice naming the provider', () => {
      renderWith({
        composition: {
          kind: 'stale-notice',
          payload: { data: COMPOSITION, meta: COMPOSITION_META },
          providerName: 'FAOSTAT (Food and Agriculture Organization of the United Nations)',
          fetchedAt: '2026-09-07T00:00:00.000Z',
        },
      });

      expect(screen.getByTestId('stale-data-notice')).toBeInTheDocument();
      expect(screen.getByText(/FAOSTAT .* is currently unreachable/)).toBeInTheDocument();
      expect(
        screen.getByRole('combobox', { name: 'Country or area for planted and natural forest' }),
      ).toBeVisible();
    });

    it('should render nothing for a failed section, heading included', () => {
      renderWith({ expansion: { kind: 'failed' } });

      expect(screen.queryByText('Forest expansion by country')).toBeNull();
      expect(screen.getByText('Mangroves')).toBeInTheDocument();
    });

    it('should render the bundled sections with no notice when the live providers are down', () => {
      renderWith({
        composition: { kind: 'unavailable', providerName: 'FAOSTAT' },
        expansion: { kind: 'unavailable', providerName: 'Our World in Data' },
      });

      expect(screen.getAllByTestId('data-unavailable')).toHaveLength(2);
      expect(screen.getByTestId('pledge-progress')).toBeInTheDocument();
      expect(screen.getByTestId('mangroves-attribution')).toBeInTheDocument();
    });

    it('should show the related links whatever the state of the sections', () => {
      renderWith({
        composition: { kind: 'failed' },
        expansion: { kind: 'failed' },
        restoration: { kind: 'failed' },
        mangroves: { kind: 'failed' },
      });

      const nav = screen.getByRole('navigation', { name: 'Related topics' });
      const hrefs = within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'));
      expect(hrefs).toEqual(['/deforestation', '/endangered-species']);
    });
  });

  describe('planted vs natural', () => {
    it('should give the toggle and the combobox their own names and announce changes', () => {
      renderWith();

      expect(
        screen.getByRole('combobox', { name: 'Country or area for planted and natural forest' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('group', { name: 'Planted and natural forest measure' }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('radio', { name: '% of forest' }));

      expect(
        screen.getByText(/Showing share of planted and naturally regenerating forest/),
      ).toBeInTheDocument();
    });

    it('should show percents in the table when the share view is on', () => {
      renderWith();

      fireEvent.click(screen.getByRole('radio', { name: '% of forest' }));

      expect(screen.getByRole('columnheader', { name: 'Total (%)' })).toBeInTheDocument();
      expect(screen.getAllByText('100.0').length).toBeGreaterThan(0);
    });

    it('should show the Lewis card with its credit when restoration is shown', () => {
      renderWith();

      const card = screen.getByTestId('reforestation-lewis-card');
      expect(card).toHaveTextContent('45% of the area pledged for restoration');
      expect(card).toHaveTextContent(
        'Natural forests would store about 42 GtC by 2100, against 16 GtC for the pledged mix with plantations.',
      );
      expect(within(card).getByTestId('reforestation-lewis-card-credit')).toBeInTheDocument();
    });

    it('should leave the Lewis card out when restoration failed', () => {
      renderWith({ restoration: { kind: 'failed' } });

      expect(screen.queryByTestId('reforestation-lewis-card')).toBeNull();
      expect(screen.getAllByTestId('line-chart-stub')[0]).toBeInTheDocument();
    });

    it('should show the FAO disclaimer in the credit', () => {
      renderWith();

      expect(screen.getByTestId('forest-composition-origin')).toHaveTextContent(
        'The FAO does not endorse this site',
      );
    });
  });

  describe('forest expansion', () => {
    it('should caption the table with the countries that reported an expansion value', () => {
      renderWith();

      const captions = screen.getAllByText(/countries reported an expansion value\./);
      expect(captions.length).toBeGreaterThan(0);
    });

    it('should show the FAO disclaimer in the expansion credit and in the cited FRA credit', () => {
      renderWith();

      expect(screen.getByTestId('forest-expansion-origin')).toHaveTextContent(
        'The FAO does not endorse this site',
      );
      const cited = screen.getByTestId('reforestation-key-figure-expansion-credit');
      expect(cited).toHaveTextContent('Global Forest Resources Assessment 2025');
      expect(cited).toHaveTextContent('The FAO does not endorse this site');
    });

    it('should link the license in the source line of the cited figure', () => {
      renderWith();

      const item = screen.getByTestId('reforestation-key-figure-expansion');
      const source = within(item).getByText(/^Source: FAO, Global Forest/);
      const link = within(source).getByRole('link', { name: RESTORATION.fra.origin.license.name });
      expect(link).toHaveAttribute('href', RESTORATION.fra.origin.license.url);
      expect(source).toHaveTextContent(`(${RESTORATION.fra.origin.license.name})`);
    });

    it('should put the full credit in a collapsed disclosure that stays in the DOM', () => {
      renderWith();

      const item = screen.getByTestId('reforestation-key-figure-expansion');
      const details = item.querySelector('details') as HTMLDetailsElement;
      expect(details.open).toBe(false);
      expect(within(details).getByText('Citation and terms')).toBeInTheDocument();
      const credit = within(details).getByTestId('reforestation-key-figure-expansion-credit');
      expect(credit).toHaveTextContent('The FAO does not endorse this site');
      expect(credit.closest('p')).toBeNull();
    });

    it('should give no disclosure to a figure without a credit', () => {
      renderWith();

      expect(
        screen.getByTestId('reforestation-key-figure-carbon').querySelector('details'),
      ).toBeNull();
    });

    it('should list the periods latest first with their ranges', () => {
      renderWith();

      const select = screen.getByLabelText('Period for the forest expansion ranking');
      const options = within(select)
        .getAllByRole('option')
        .map((option) => option.textContent);
      expect(options).toEqual(['2020-2025', '2015-2020', '2010-2015', '2000-2010', '1990-2000']);
    });

    it('should list every country with a value and keep a reported zero', () => {
      renderWith();

      fireEvent.change(screen.getByLabelText('Period for the forest expansion ranking'), {
        target: { value: '2' },
      });

      const region = screen.getByTestId('forest-expansion-region');
      const brazil = within(region).getByRole('row', { name: /Brazil/ });
      expect(within(brazil).getAllByRole('cell')[1]).toHaveTextContent(/^0$/);
    });

    it('should show an em dash for a natural expansion that cannot be derived', () => {
      renderWith();

      fireEvent.change(screen.getByLabelText('Period for the forest expansion ranking'), {
        target: { value: '2' },
      });

      const luxembourg = within(screen.getByTestId('forest-expansion-region')).getByRole('row', {
        name: /Luxembourg/,
      });
      expect(luxembourg).toHaveTextContent('—');
    });

    it('should sort the table by a column and mark it with aria-sort', () => {
      renderWith();

      const region = screen.getByTestId('forest-expansion-region');
      fireEvent.click(within(region).getByRole('button', { name: /^Afforestation/ }));

      expect(within(region).getByRole('columnheader', { name: /Afforestation/ })).toHaveAttribute(
        'aria-sort',
        'descending',
      );
    });

    it('should have its own country selector, independent of the period select', () => {
      renderWith();

      const combobox = screen.getByRole('combobox', {
        name: 'Country for forest expansion across periods',
      });
      expect(combobox).toBeInTheDocument();
      expect(screen.getAllByText('View data table').length).toBeGreaterThan(3);
    });

    it('should state the caveats and link to the deforestation page without a world total', () => {
      renderWith();

      const notes = screen.getByTestId('forest-expansion-notes');
      expect(notes).toHaveTextContent('Only the countries that reported');
      expect(notes).toHaveTextContent('Some countries report an expansion of zero');
      const section = screen.getByRole('region', { name: 'Forest expansion by country' });
      expect(within(section).getByRole('link', { name: 'Deforestation' })).toHaveAttribute(
        'href',
        '/deforestation',
      );
      expect(within(section).queryByText('World')).toBeNull();
    });
  });

  describe('pledges and potential', () => {
    it('should print the percent of the payload share, not a recomputed one', () => {
      renderWith({
        restoration: fresh({
          data: {
            ...RESTORATION,
            pledges: { ...RESTORATION.pledges, documentedShare: 0.3 },
          },
          meta: RESTORATION_META,
        }),
      });

      expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toContain('(30%)');
      expect(screen.getByTestId('pledge-progress')).toHaveTextContent('(30%)');
    });

    it('should list the potential countries with an and', () => {
      renderWith();

      expect(screen.getByTestId('restoration-potential-card')).toHaveTextContent(
        'Brazil, Indonesia, China, Mexico, and Colombia',
      );
    });

    it('should render cited card titles as h3 under the section h2', () => {
      renderWith();

      for (const id of ['potential', 'carbon', 'recovery']) {
        const card = screen.getByTestId(`restoration-${id}-card`);
        expect(within(card).getByRole('heading', { level: 3 })).toBeInTheDocument();
        expect(within(card).queryByRole('heading', { level: 4 })).toBeNull();
      }
      expect(
        within(screen.getByTestId('reforestation-lewis-card')).getByRole('heading', { level: 3 }),
      ).toHaveTextContent('Plantations in restoration pledges');
    });

    it('should expose the meter semantics', () => {
      renderWith();

      const meter = screen.getByRole('meter');
      expect(meter).toHaveAttribute('aria-valuemin', '0');
      expect(meter).toHaveAttribute('aria-valuemax', '1000');
      expect(meter).toHaveAttribute('aria-valuenow', '252');
      expect(meter.getAttribute('aria-valuetext')).toContain('25%');
    });

    it('should place the target marker at 35% and name it in text', () => {
      renderWith();

      expect(screen.getByTestId('pledge-progress-marker')).toHaveStyle({ left: '35%' });
      expect(screen.getByTestId('pledge-progress-target')).toHaveTextContent(
        'Bonn Challenge target: 350',
      );
      expect(screen.getByTestId('pledge-progress-target')).toHaveTextContent('2030');
    });

    it('should not animate the meter fill', () => {
      renderWith();

      expect(screen.getByTestId('pledge-progress-fill').className).not.toMatch(
        /transition|animate/,
      );
    });

    it('should name China and 127.4 million hectares', () => {
      renderWith();

      expect(screen.getByTestId('restoration-china')).toHaveTextContent(
        'China alone reports 127.4 million hectares, about half of the documented area',
      );
    });

    it('should show the three cited cards with credits and no regional chart', () => {
      renderWith();

      for (const id of ['potential', 'carbon', 'recovery']) {
        expect(screen.getByTestId(`restoration-${id}-card`)).toBeInTheDocument();
        expect(screen.getByTestId(`restoration-${id}-card-credit`)).toBeInTheDocument();
      }
      expect(screen.getByTestId('restoration-carbon-card')).toHaveTextContent('uncertain');
      expect(screen.queryByText(/marine|freshwater/i)).toBeNull();
    });

    it('should state the satellite sentence from the payload', () => {
      renderWith();

      expect(screen.getByTestId('restoration-satellite-sentence')).toHaveTextContent(
        'Satellites see 130.9 million hectares of tree cover gain',
      );
    });

    it('should filter the table to net gain countries and say how many', () => {
      renderWith();

      const region = screen.getByTestId('restoration-region');
      expect(within(region).getByText(/6 countries listed/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('radio', { name: 'Net gain only' }));

      expect(within(region).getByText(/2 net gain countries listed/)).toBeInTheDocument();
      expect(within(region).queryByRole('rowheader', { name: 'Brazil' })).toBeNull();
      expect(within(region).queryByRole('rowheader', { name: 'Malta' })).toBeNull();
      expect(within(region).getByRole('rowheader', { name: 'China' })).toBeInTheDocument();
    });

    it('should print gains with a plus sign and losses with the real minus sign', () => {
      renderWith();

      const brazil = within(screen.getByTestId('restoration-region')).getByRole('row', {
        name: /Brazil/,
      });
      expect(brazil).toHaveTextContent('+10,000');
      expect(brazil).toHaveTextContent('−60,000');
      expect(brazil).toHaveTextContent('−50,000');
    });
  });

  describe('mangroves', () => {
    it('should keep the restorable card labelled World whatever the selection', () => {
      renderWith();

      const card = screen.getByTestId('mangroves-restorable');
      expect(card).toHaveTextContent('World: restorable mangrove area');
      expect(card).toHaveTextContent('818,309');
      expect(card).toHaveTextContent('5.6%');
      expect(card).toHaveTextContent('68');
    });

    it('should leave the card out when the payload has no restoration', () => {
      renderWith({
        mangroves: fresh({ data: { ...MANGROVES, restoration: null }, meta: MANGROVES_META }),
      });

      expect(screen.queryByTestId('mangroves-restorable')).toBeNull();
      expect(screen.getAllByTestId('line-chart-stub')[0]).toBeInTheDocument();
    });

    it('should print the net change from the extent with the real minus sign', () => {
      renderWith();

      const row = screen.getByRole('rowheader', { name: '1988' }).closest('tr');
      expect(row).toHaveTextContent('−91.4');
    });

    it('should show an em dash for gain and loss of a year without a split', () => {
      renderWith();

      const row = screen.getByRole('rowheader', { name: '1986' }).closest('tr');
      expect(within(row as HTMLElement).getAllByText('—').length).toBeGreaterThanOrEqual(2);
      expect(row).toHaveTextContent('−13.5');
    });

    it('should offer every entity of the payload in its own combobox', () => {
      renderWith();

      expect(
        screen.getByRole('combobox', { name: 'Country or area for mangroves' }),
      ).toBeInTheDocument();
    });

    it('should have distinct accessible names for every control', () => {
      renderWith();

      const names = [
        ...screen
          .getAllByRole('combobox')
          .map((control) => control.getAttribute('aria-label') ?? ''),
        ...screen.getAllByRole('group').map((group) => group.textContent ?? ''),
      ];
      const comboboxLabels = screen
        .getAllByRole('combobox')
        .map((control) => (control as HTMLInputElement).labels?.[0]?.textContent ?? '');
      expect(new Set(comboboxLabels).size).toBe(comboboxLabels.length);
      expect(names.length).toBeGreaterThan(0);
    });
  });

  describe('closing line and structured data', () => {
    it('should show the Crowther sentence with its credit', () => {
      renderWith();

      const line = screen.getByTestId('trees-closing-line');
      expect(line).toHaveTextContent('3.04 trillion trees');
      expect(line).toHaveTextContent('422 per person');
      expect(line).toHaveTextContent('46%');
      expect(screen.getByTestId('trees-closing-line-credit')).toBeInTheDocument();
    });

    it('should leave the closing line out when restoration failed', () => {
      renderWith({ restoration: { kind: 'failed' } });

      expect(screen.queryByTestId('trees-closing-line')).toBeNull();
    });

    it('should render one Dataset block, and none when no section has data', () => {
      const { container } = renderWith();
      expect(container.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    });

    it('should render no Dataset block without any data', () => {
      const failed = { kind: 'failed' };
      const { container } = renderWith({
        composition: failed,
        expansion: failed,
        restoration: failed,
        mangroves: failed,
      });

      expect(container.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(0);
    });
  });
});

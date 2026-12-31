import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';

import { RankingTable, type RankingColumn } from '@/components/RankingTable';
import { scrollRowIntoRegion } from '@/lib/scrollRowIntoRegion';

jest.mock('@/lib/scrollRowIntoRegion', () => ({ scrollRowIntoRegion: jest.fn() }));

interface Row {
  rank: number | null;
  code: string;
  name: string;
  iso2: string | null;
  area: number;
  share: number | null;
}

type Key = 'area' | 'share' | 'comment';

const ROWS: Row[] = [
  { rank: 1, code: 'BRA', name: 'Brazil', iso2: 'BR', area: 30, share: 3.5 },
  { rank: 2, code: 'ARG', name: 'Argentina', iso2: 'AR', area: 20, share: 7 },
  { rank: null, code: 'NRU', name: 'Nauru', iso2: 'NR', area: 0, share: null },
];

const COLUMNS: RankingColumn<Row, Key>[] = [
  { key: 'area', header: 'Area', format: ({ area }) => `${area} ha` },
  { key: 'share', header: 'Share', format: ({ share }) => (share === null ? null : `${share}%`) },
  { key: 'comment', header: 'Comment', format: () => 'ok', sortable: false },
];

type Props = ComponentProps<typeof RankingTable<Row, Key>>;

const PROPS: Props = {
  rows: ROWS,
  columns: COLUMNS,
  placeOf: (row) => row,
  placeHeader: 'Country',
  sort: { key: 'area', order: 'descending' },
  onSortChange: jest.fn(),
  selectedCode: null,
  onSelect: jest.fn(),
  caption: 'Countries ranked by area, 2024',
  srLabel: 'countries ranked',
  testId: 'sample-ranking',
};

function renderTable(props: Partial<Props> = {}) {
  const view = render(<RankingTable {...PROPS} {...props} />);
  return {
    ...view,
    update: (next: Partial<Props>) =>
      view.rerender(<RankingTable {...PROPS} {...props} {...next} />),
  };
}

const region = () => screen.getByTestId('sample-ranking-region');
const rowOf = (name: string) =>
  screen.getByRole('rowheader', { name }).closest('tr') as HTMLTableRowElement;
const cellsOf = (name: string) =>
  within(rowOf(name))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const sortHeader = (name: RegExp) => screen.getByRole('columnheader', { name });

describe('RankingTable', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('structure', () => {
    it('should be collapsed under "View data table" with its own accessible name', () => {
      const { container } = renderTable();
      expect(container.querySelector('details')).not.toHaveAttribute('open');
      expect(container.querySelector('summary')).toHaveTextContent(
        'View data table: countries ranked',
      );
    });

    it('should caption the table and name its focusable scroll region after the caption', () => {
      renderTable();
      expect(within(region()).getByRole('table')).toHaveAccessibleName(PROPS.caption);
      expect(region()).toHaveAccessibleName(`${PROPS.caption}, scrollable`);
      expect(region()).toHaveAttribute('tabindex', '0');
    });

    it('should keep the header row visible while the region scrolls', () => {
      renderTable();
      expect(region().querySelector('thead')).toHaveClass('sticky', 'top-0');
    });

    it('should name the region with its own label when there is one', () => {
      renderTable({ regionLabel: 'Countries ranked by area in 2024' });
      expect(region()).toHaveAccessibleName('Countries ranked by area in 2024, scrollable');
      expect(within(region()).getByRole('table')).toHaveAccessibleName(PROPS.caption);
    });

    it('should head the places as the page asks', () => {
      renderTable({ placeHeader: 'Place' });
      expect(screen.getByRole('columnheader', { name: 'Place' })).toBeInTheDocument();
      expect(screen.queryByRole('columnheader', { name: 'Country' })).not.toBeInTheDocument();
    });

    it('should list the rows in the given order with rank, place and values', () => {
      renderTable();
      expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
        'Brazil',
        'Argentina',
        'Nauru',
      ]);
      expect(cellsOf('Argentina')).toEqual(['2', '20 ha', '7%', 'ok']);
    });

    it('should show an em dash for a missing rank and a missing value, and keep a real zero', () => {
      renderTable();
      expect(cellsOf('Nauru')).toEqual(['—', '0 ha', '—', 'ok']);
    });

    it('should give the table a minimum width only when it is wide', () => {
      const { update } = renderTable();
      expect(screen.getByRole('table')).not.toHaveClass('min-w-xl');
      update({ wide: true });
      expect(screen.getByRole('table')).toHaveClass('min-w-xl');
    });

    it('should say the note under the region only when there is one', () => {
      const { update } = renderTable();
      expect(screen.queryByTestId('sample-ranking-note')).not.toBeInTheDocument();
      update({ note: 'A dash means no value.' });
      expect(screen.getByTestId('sample-ranking-note')).toHaveTextContent('A dash means no value.');
      expect(region()).not.toContainElement(screen.getByTestId('sample-ranking-note'));
    });
  });

  describe('selection', () => {
    it('should report the code of the pressed place', () => {
      const onSelect = jest.fn();
      renderTable({ onSelect });
      fireEvent.click(screen.getByRole('button', { name: 'Argentina' }));
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith('ARG');
    });

    it('should make every place button at least 44 px high', () => {
      renderTable();
      for (const { name } of ROWS) {
        expect(screen.getByRole('button', { name })).toHaveClass('min-h-11');
      }
    });

    it('should mark only the selected row', () => {
      renderTable({ selectedCode: 'ARG' });
      expect(rowOf('Argentina')).toHaveAttribute('aria-current', 'true');
      expect(rowOf('Argentina')).toHaveClass('bg-hover');
      expect(screen.getAllByRole('button', { pressed: true })).toEqual([
        screen.getByRole('button', { name: 'Argentina' }),
      ]);
      expect(rowOf('Brazil')).not.toHaveAttribute('aria-current');
      expect(rowOf('Brazil')).not.toHaveClass('bg-hover');
    });

    it.each([null, 'OWID_WRL'])('should mark no row when the selection is %s', (selectedCode) => {
      const { container } = renderTable({ selectedCode });
      expect(container.querySelector('[aria-current]')).toBeNull();
      expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument();
    });
  });

  describe('keeping the selected row in view', () => {
    const scroll = jest.mocked(scrollRowIntoRegion);

    it.each<[string, Partial<Props>]>([
      ['selection', { selectedCode: 'BRA' }],
      ['caption', { caption: 'Countries ranked by area, 2023' }],
      ['sort column', { sort: { key: 'share', order: 'descending' } }],
      ['order', { sort: { key: 'area', order: 'ascending' } }],
    ])('should bring the row into view when the %s changes', (_what, change) => {
      const { update } = renderTable({ selectedCode: 'ARG' });
      scroll.mockClear();
      update(change);
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll).toHaveBeenCalledWith(
        region(),
        rowOf(change.selectedCode === 'BRA' ? 'Brazil' : 'Argentina'),
      );
    });

    it('should not scroll when the same content is rendered again', () => {
      const { update } = renderTable({ selectedCode: 'ARG' });
      scroll.mockClear();
      update({ rows: [...ROWS], sort: { ...PROPS.sort } });
      expect(scroll).not.toHaveBeenCalled();
    });

    it('should bring the row into view when the table opens, not when it closes', () => {
      const { container } = renderTable({ selectedCode: 'ARG' });
      const details = container.querySelector('details') as HTMLDetailsElement;
      scroll.mockClear();
      details.open = true;
      fireEvent(details, new Event('toggle'));
      expect(scroll).toHaveBeenCalledWith(region(), rowOf('Argentina'));
      scroll.mockClear();
      details.open = false;
      fireEvent(details, new Event('toggle'));
      expect(scroll).not.toHaveBeenCalled();
    });
  });

  describe('sorting', () => {
    it('should expose the order of the active column only', () => {
      renderTable({ sort: { key: 'share', order: 'ascending' } });
      expect(sortHeader(/^Share/)).toHaveAttribute('aria-sort', 'ascending');
      expect(sortHeader(/^Area/)).not.toHaveAttribute('aria-sort');
    });

    it('should reverse the active column', () => {
      const onSortChange = jest.fn();
      renderTable({ onSortChange });
      fireEvent.click(screen.getByRole('button', { name: /^Area/ }));
      expect(onSortChange).toHaveBeenCalledWith({ key: 'area', order: 'ascending' });
    });

    it.each([
      ['highest first by default', undefined, 'descending'],
      ['lowest first when the page asks', 'ascending', 'ascending'],
    ] as const)('should sort by another column %s', (_what, firstOrder, order) => {
      const onSortChange = jest.fn();
      renderTable({ onSortChange, firstOrder });
      fireEvent.click(screen.getByRole('button', { name: /^Share/ }));
      expect(onSortChange).toHaveBeenCalledWith({ key: 'share', order });
    });

    it('should give a column that only informs a plain header', () => {
      renderTable();
      const header = sortHeader(/^Comment$/);
      expect(header).not.toHaveAttribute('aria-sort');
      expect(within(header).queryByRole('button')).not.toBeInTheDocument();
    });
  });
});

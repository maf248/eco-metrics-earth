import { CATEGORY_DESCRIPTIONS, getCategoryMetadataTitle } from '@/lib/categoryMetadata';
import { CATEGORY_SKELETONS } from '@/lib/categorySkeletons';
import { LIVE_CATEGORY_SUMMARIES, SUMMARY_MAX_LENGTH } from '@/lib/liveCategories';

describe('reforestation metadata', () => {
  it('should use the title override with the site suffix under 60 characters', () => {
    const title = getCategoryMetadataTitle('reforestation');

    expect(title).toBe('Reforestation Data by Country');
    expect(`${title} | eco-metrics earth`.length).toBeLessThanOrEqual(60);
  });

  it('should describe the live content in 110 to 160 characters, naming the sources', () => {
    const description = CATEGORY_DESCRIPTIONS.reforestation;

    expect(description).toBe(
      'Reforestation data: planted vs natural forest, forest expansion by country, restoration pledges and mangroves. Data from FAO, Our World in Data and GMW.',
    );
    expect(description.length).toBeGreaterThanOrEqual(110);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).not.toMatch(/coming/i);
  });

  it('should have a home summary of at most 120 characters', () => {
    const summary = LIVE_CATEGORY_SUMMARIES.reforestation ?? '';

    expect(summary).toBe(
      'How much forest is planted, which countries expand theirs, how far restoration pledges got, and how mangroves fare.',
    );
    expect(summary.length).toBeLessThanOrEqual(SUMMARY_MAX_LENGTH);
  });

  it('should declare a skeleton with the intro, four figures and the first card', () => {
    const blocks = CATEGORY_SKELETONS.reforestation ?? [];

    expect(blocks.map(({ kind }) => kind)).toEqual(['intro', 'figureGrid', 'explorer']);
    const grid = blocks[1];
    expect(grid.kind === 'figureGrid' && grid.figures).toHaveLength(4);
    const explorer = blocks[2];
    expect(explorer.kind === 'explorer' && explorer.intro).toContain('naturally');
  });
});

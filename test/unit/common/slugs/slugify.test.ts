import { firstFreeSlug, slugify } from '../../../../src/common/slugs/slugify';
import { SLUG_MAX_LENGTH, SLUG_PATTERN } from '../../../../src/common/slugs/slugs.constants';

describe('slugify', () => {
  it.each([
    ['The Blue Elephant', 'the-blue-elephant'],
    ['  Spider-Man: No Way Home!  ', 'spider-man-no-way-home'],
    ["Ocean's Eleven", 'oceans-eleven'],
    ['Amélie', 'amelie'],
    ['Crème Brûlée & Co.', 'creme-brulee-co'],
    ['الفيل الأزرق', 'الفيل-الازرق'],
    ['Maqady Zamalek 2', 'maqady-zamalek-2'],
  ])('%s → %s', (name, slug) => {
    expect(slugify(name, 'movie')).toBe(slug);
    expect(SLUG_PATTERN.test(slug)).toBe(true);
  });

  it('never gives digits only, so a slug is never read as an id', () => {
    expect(slugify('1917', 'movie')).toBe('1917-movie');
    expect(slugify('2 0 1 2', 'theater')).toBe('2-0-1-2-theater');
  });

  it('gives the kind for a name without letters or digits', () => {
    expect(slugify('!!!', 'person')).toBe('person');
  });

  it('cuts a long name, leaving room for a suffix and no trailing hyphen', () => {
    const slug = slugify(`${'word '.repeat(60)}end`, 'movie');
    expect(slug.length).toBeLessThanOrEqual(SLUG_MAX_LENGTH - 8);
    expect(slug.endsWith('-')).toBe(false);
    expect(`${slug}-9999`.length).toBeLessThanOrEqual(SLUG_MAX_LENGTH);
  });
});

describe('firstFreeSlug', () => {
  it('keeps the base when free, else the first free -<n>', () => {
    expect(firstFreeSlug('dune', new Set())).toBe('dune');
    expect(firstFreeSlug('dune', new Set(['dune']))).toBe('dune-2');
    expect(firstFreeSlug('dune', new Set(['dune', 'dune-2', 'dune-4']))).toBe('dune-3');
  });
});

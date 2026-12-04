import { isIdOrSlug } from '../../../../src/common/slugs/is-id-or-slug';
import { ID_OR_SLUG_PATTERN } from '../../../../src/common/slugs/slugs.constants';

describe('isIdOrSlug', () => {
  it.each([4, 'the-blue-elephant', '1917-movie', 'الفيل-الازرق'])('accepts %p', (value) => {
    expect(isIdOrSlug(value)).toBe(true);
  });

  it.each([0, -3, 1.5, Number.MAX_SAFE_INTEGER + 1, '42', '', '-x', 'a--b', 'A', 'a_b', null])(
    'refuses %p',
    (value) => {
      expect(isIdOrSlug(value)).toBe(false);
    },
  );
});

describe('ID_OR_SLUG_PATTERN', () => {
  it.each(['42', 'the-blue-elephant', 'الفيل-الازرق'])('matches %p', (value) => {
    expect(ID_OR_SLUG_PATTERN.test(value)).toBe(true);
  });

  it.each(['', 'The-Blue', '-x', 'a/b', '../etc'])('refuses %p', (value) => {
    expect(ID_OR_SLUG_PATTERN.test(value)).toBe(false);
  });
});

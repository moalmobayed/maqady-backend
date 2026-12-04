import { SLUG_MAX_LENGTH, SLUG_SUFFIX_ROOM } from './slugs.constants';
import type { SlugKind } from './types';

/**
 * The base slug of a name: lowercase, accents and Arabic diacritics dropped, apostrophes
 * removed, every other run of non-letters and non-digits one hyphen, cut to leave room for a
 * `-<n>` suffix. Letters of any script stay (an Arabic title keeps an Arabic slug). A name with
 * no letters or digits gives the kind (`movie`); one of digits only gets the kind after it
 * (`1917-movie`), since a path segment of digits is an id.
 */
export function slugify(name: string, kind: SlugKind): string {
  const words = name
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/['’ʼ]/g, '')
    .replace(/[^\p{Ll}\p{Lo}\p{Lm}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  const cut = words
    .slice(0, SLUG_MAX_LENGTH - SLUG_SUFFIX_ROOM - kind.length - 1)
    .replace(/-+$/, '');
  if (cut === '') return kind;
  return /^[0-9-]+$/.test(cut) ? `${cut}-${kind}` : cut;
}

/** `base`, then `base-2`, `base-3`… : the first one `taken` does not hold. */
export function firstFreeSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

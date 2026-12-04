import type { SLUG_KINDS } from './enums';

export type SlugKind = (typeof SLUG_KINDS)[number];

/** Where a kind's slugs live: its own table and the table of its old slugs. */
export interface SlugTables {
  readonly table: 'movies' | 'people' | 'theaters';
  readonly aliasTable: 'movie_slug_aliases' | 'person_slug_aliases' | 'theater_slug_aliases';
  readonly ownerColumn: 'movie_id' | 'person_id' | 'theater_id';
}

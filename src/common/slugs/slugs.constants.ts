import type { SlugKind, SlugTables } from './types';

/** Longest slug stored (`VARCHAR(120)`), suffix included. */
export const SLUG_MAX_LENGTH = 120;

/** Room kept for a `-<n>` suffix when the base is cut to length. */
export const SLUG_SUFFIX_ROOM = 8;

/**
 * A slug: lowercase letters (any script) and digits in hyphen-separated words. It is never
 * digits only, so a path segment of digits is always an id.
 */
export const SLUG_PATTERN = /^[\p{Ll}\p{Lo}\p{Lm}\p{N}]+(?:-[\p{Ll}\p{Lo}\p{Lm}\p{N}]+)*$/u;

/** An id or a slug, as a public page's path segment carries it. */
export const ID_OR_SLUG_PATTERN =
  /^(?:[1-9][0-9]{0,15}|[\p{Ll}\p{Lo}\p{Lm}\p{N}]+(?:-[\p{Ll}\p{Lo}\p{Lm}\p{N}]+)*)$/u;

export const SLUG_TABLES: Readonly<Record<SlugKind, SlugTables>> = {
  movie: { table: 'movies', aliasTable: 'movie_slug_aliases', ownerColumn: 'movie_id' },
  person: { table: 'people', aliasTable: 'person_slug_aliases', ownerColumn: 'person_id' },
  theater: { table: 'theaters', aliasTable: 'theater_slug_aliases', ownerColumn: 'theater_id' },
};

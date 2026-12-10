import type { SORT_KEY_KINDS, SORT_ORDERS } from './enums';

/** The value a list is sorted by: a number, text (an ISO time, a name), or null. */
export type SortKey = string | number | null;

/** The kind of value a list sorts by; a cursor's sort key must be of that kind. */
export type SortKeyKind = (typeof SORT_KEY_KINDS)[number];

/** Where the next page starts: after the row with this sort key and id. */
export interface CursorPosition {
  readonly sortKey: SortKey;
  readonly id: number;
}

/** One page of a list (design §11): `{ items, nextCursor, total }`. */
export interface Page<T> {
  readonly items: readonly T[];
  /** Pass back as `cursor` for the next page; null on the last page. */
  readonly nextCursor: string | null;
  /** How many items the whole list has, with the same filters. */
  readonly total: number;
}

/** A validated page request. */
export interface PageRequest {
  readonly after: CursorPosition | null;
  readonly limit: number;
}

/** The page part of a list query, as `PageQuery` validated it. */
export interface PageQueryInput {
  readonly cursor?: string;
  readonly limit?: number;
}

/** The direction of a page-mode sort. */
export type SortOrder = (typeof SORT_ORDERS)[number];

/** Which page a page-mode list answers (ADR 0005), as `PageNumbersResponse` shows it. */
export interface PageNumbers {
  /** The page asked for, from 1. */
  readonly page: number;
  readonly pageSize: number;
  /** `ceil(total / pageSize)`: 0 when nothing matches. */
  readonly totalPages: number;
}

/** A page of a page-mode list: a `Page` (with `nextCursor` always null) and its numbers. */
export interface NumberedPage<T> extends Page<T>, PageNumbers {}

/**
 * A validated page-mode request (ADR 0005). It is also a `PageRequest` with no cursor and
 * `limit` = `pageSize`, so code that slices `rows` to `limit` works unchanged; a repository tells
 * the two apart with `isPageNumberRequest()`.
 */
export interface PageNumberRequest<S extends string = string> extends PageRequest {
  readonly after: null;
  readonly page: number;
  /** `(page - 1) * pageSize`. */
  readonly offset: number;
  readonly sort: S;
  readonly order: SortOrder;
}

/** The request of a list that has both modes: cursor (default) or page. */
export type ListRequest<S extends string = string> = PageRequest | PageNumberRequest<S>;

/** The page-mode part of a list query, as `PageNumberQueryOf()` validated it. */
export interface PageNumberQueryInput<S extends string = string> {
  readonly page?: number;
  readonly pageSize?: number;
  readonly sort?: S;
  readonly order?: SortOrder;
}

/** A list query with both modes. */
export type ListQueryInput<S extends string = string> = PageQueryInput & PageNumberQueryInput<S>;

/**
 * One `ORDER BY` term of a page-mode sort key: a code-constant SQL expression (never input), its
 * bindings, and whether the column is nullable (then nulls sort last in both directions). The
 * sort's direction is appended to every term, then the list's id in the same direction.
 */
export interface SortTerm {
  readonly sql: string;
  readonly bindings?: readonly (string | number | boolean | Date | null)[];
  readonly nullable?: boolean;
}

/** The `ORDER BY` terms of each sort key of a list. */
export type SortTerms<S extends string> = Readonly<Record<S, readonly SortTerm[]>>;

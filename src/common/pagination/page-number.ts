import { AppError } from '../errors/app-error';
import { toPageRequest } from './cursor';
import {
  DEFAULT_PAGE_NUMBER_SIZE,
  DEFAULT_SORT_ORDER,
  MAX_PAGE_NUMBER,
  MAX_PAGE_SIZE,
} from './pagination.constants';
import type { ListQueryInput, ListRequest, SortKeyKind } from './types';

/**
 * Page mode (ADR 0005): the admin tables' `?page=&pageSize=&sort=&order=`, beside cursor mode on
 * the same endpoints. A page is `OFFSET (page - 1) * pageSize` rows into the list in the sort's
 * order, then `id` in the same direction, so ties never reorder between pages; `total` is the
 * list's count with the same filters, so `totalPages = ceil(total / pageSize)`.
 */

/**
 * The paging part of a list's query DTO (`PageNumberQueryOf()`), for its service: the cursor
 * fields and the page-mode fields, whichever were sent.
 */
export function listQueryOf<S extends string>(query: ListQueryInput<S>): ListQueryInput<S> {
  return {
    cursor: query.cursor,
    limit: query.limit,
    page: query.page,
    pageSize: query.pageSize,
    sort: query.sort,
    order: query.order,
  };
}

/** The page-mode paragraph of an admin list's OpenAPI description; the list adds its sorts. */
export const PAGE_MODE_DOC =
  'Page mode (admin tables, ADR 0005): send `page` (from 1) and optionally `pageSize` (1 to 100, default 25), `sort` and `order` (`asc` or `desc`, default `desc`) for `{ items, nextCursor: null, total, page, pageSize, totalPages }`, sorted by `sort` then id in the same direction, with `total` under the same filters. A page past the last one has no items. `page` with `cursor` or `limit`, or `pageSize`, `sort` or `order` without `page`, is `VALIDATION_FAILED`; without `page` the list is cursor-paged as before.';

/**
 * The request of a list with both modes. Without `page` it is cursor mode, exactly as before
 * (`toPageRequest()`), and `pageSize`, `sort` and `order` are refused. With `page`, `cursor` and
 * `limit` are refused. The DTO (`PageNumberQueryOf()`) refuses the same; this is the service's
 * own guard.
 */
export function toListRequest<S extends string>(
  query: ListQueryInput<S>,
  kind: SortKeyKind | undefined,
  defaultSort: S,
): ListRequest<S> {
  if (query.page === undefined) {
    const pageOnly = (['pageSize', 'sort', 'order'] as const).filter(
      (field) => query[field] !== undefined,
    );
    if (pageOnly.length > 0) {
      throw invalid(pageOnly.map((field) => ({ field, message: `${field} needs page` })));
    }
    return toPageRequest(query, kind);
  }
  const cursorOnly = (['cursor', 'limit'] as const).filter((field) => query[field] !== undefined);
  if (cursorOnly.length > 0) {
    throw invalid([
      { field: 'page', message: `page can't be sent with ${cursorOnly.join(' or ')}` },
    ]);
  }
  const page = query.page;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_NUMBER_SIZE;
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE_NUMBER) {
    throw invalid([
      { field: 'page', message: `page must be an integer from 1 to ${MAX_PAGE_NUMBER}` },
    ]);
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw invalid([
      { field: 'pageSize', message: `pageSize must be an integer from 1 to ${MAX_PAGE_SIZE}` },
    ]);
  }
  return {
    after: null,
    limit: pageSize,
    page,
    offset: (page - 1) * pageSize,
    sort: query.sort ?? defaultSort,
    order: query.order ?? DEFAULT_SORT_ORDER,
  };
}

function invalid(fields: readonly { field: string; message: string }[]): AppError {
  return new AppError('VALIDATION_FAILED', undefined, {
    fields: fields.map(({ field, message }) => ({ field, messages: [message] })),
  });
}

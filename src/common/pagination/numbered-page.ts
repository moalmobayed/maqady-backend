import type { ListRequest, NumberedPage, Page, PageNumberRequest, PageNumbers } from './types';

/** Page mode's results (ADR 0005); its requests are `page-number.ts`. */

/** True for a page-mode request. */
export function isPageNumberRequest<S extends string>(
  request: ListRequest<S>,
): request is PageNumberRequest<S> {
  return 'page' in request;
}

/** A page-mode page: the rows (at most `pageSize`) as items, with the page numbers. */
export function toNumberedPage<Row, Item>(
  rows: readonly Row[],
  request: PageNumberRequest,
  total: number,
  toItem: (row: Row) => Item,
): NumberedPage<Item> {
  return {
    items: rows.slice(0, request.limit).map(toItem),
    nextCursor: null,
    total,
    page: request.page,
    pageSize: request.limit,
    totalPages: Math.ceil(total / request.limit),
  };
}

/**
 * The fields of a page besides `items`, for a response mapper: `nextCursor` and `total`, and in
 * page mode `page`, `pageSize` and `totalPages`. Cursor mode answers exactly what it did before.
 */
export function pageFieldsOf(
  page: Page<unknown>,
): Pick<Page<unknown>, 'nextCursor' | 'total'> & Partial<PageNumbers> {
  const fields = { nextCursor: page.nextCursor, total: page.total };
  if (!isNumberedPage(page)) return fields;
  return { ...fields, page: page.page, pageSize: page.pageSize, totalPages: page.totalPages };
}

function isNumberedPage<T>(page: Page<T>): page is NumberedPage<T> {
  return 'page' in page && typeof (page as NumberedPage<T>).page === 'number';
}

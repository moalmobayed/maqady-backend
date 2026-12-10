import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AppError } from '../../../../src/common/errors/app-error';
import { toPage } from '../../../../src/common/pagination/cursor';
import { PageNumberQueryOf } from '../../../../src/common/pagination/dto/page-number-query.dto';
import { pageFieldsOf, toNumberedPage } from '../../../../src/common/pagination/numbered-page';
import { toListRequest } from '../../../../src/common/pagination/page-number';
import type { PageNumberRequest } from '../../../../src/common/pagination/types';

const SORTS = ['createdAt', 'name'] as const;

function validationFields(fn: () => unknown): string[] {
  try {
    fn();
  } catch (error) {
    if (error instanceof AppError && error.code === 'VALIDATION_FAILED') {
      return (error.details as { fields: { field: string }[] }).fields.map((f) => f.field);
    }
    throw error;
  }
  return [];
}

describe('page mode (ADR 0005)', () => {
  describe('toListRequest', () => {
    it('is cursor mode without page, exactly as toPageRequest', () => {
      expect(toListRequest({ limit: 5 }, 'instant', 'createdAt')).toEqual({
        after: null,
        limit: 5,
      });
    });

    it('is page mode with page: defaults pageSize 25, the default sort and desc', () => {
      expect(toListRequest({ page: 3 }, 'instant', 'createdAt')).toEqual({
        after: null,
        limit: 25,
        page: 3,
        offset: 50,
        sort: 'createdAt',
        order: 'desc',
      });
      expect(
        toListRequest({ page: 2, pageSize: 10, sort: 'name', order: 'asc' }, 'text', 'createdAt'),
      ).toMatchObject({ limit: 10, offset: 10, sort: 'name', order: 'asc' });
    });

    it('refuses page with cursor or limit, and page-mode fields without page', () => {
      expect(
        validationFields(() => toListRequest({ page: 1, cursor: 'abc' }, 'instant', 'createdAt')),
      ).toEqual(['page']);
      expect(
        validationFields(() => toListRequest({ page: 1, limit: 5 }, 'instant', 'createdAt')),
      ).toEqual(['page']);
      expect(
        validationFields(() => toListRequest({ sort: 'name', order: 'asc' }, 'text', 'createdAt')),
      ).toEqual(['sort', 'order']);
    });

    it('refuses an out-of-range page or pageSize', () => {
      for (const query of [{ page: 0 }, { page: 1.5 }, { page: 1, pageSize: 101 }]) {
        expect(validationFields(() => toListRequest(query, 'instant', 'createdAt'))).toHaveLength(
          1,
        );
      }
    });
  });

  describe('toNumberedPage and toPage', () => {
    const request: PageNumberRequest = {
      after: null,
      limit: 2,
      page: 2,
      offset: 2,
      sort: 'createdAt',
      order: 'desc',
    };

    it('answers the page numbers, totalPages rounded up, and no cursor', () => {
      expect(toNumberedPage([1, 2], request, 5, (n) => n * 10)).toEqual({
        items: [10, 20],
        nextCursor: null,
        total: 5,
        page: 2,
        pageSize: 2,
        totalPages: 3,
      });
      expect(toNumberedPage([], request, 0, (n) => n).totalPages).toBe(0);
    });

    it('toPage gives the numbered page for a page-mode request', () => {
      const page = toPage(
        [1, 2],
        request,
        4,
        (n) => ({ sortKey: n, id: n }),
        (n) => n,
      );
      expect(pageFieldsOf(page)).toEqual({
        nextCursor: null,
        total: 4,
        page: 2,
        pageSize: 2,
        totalPages: 2,
      });
    });

    it('pageFieldsOf keeps cursor mode to nextCursor and total', () => {
      expect(pageFieldsOf({ items: [], nextCursor: 'x', total: 1 })).toEqual({
        nextCursor: 'x',
        total: 1,
      });
    });
  });

  describe('PageNumberQueryOf', () => {
    const Query = PageNumberQueryOf(SORTS, 'UnitTestSort', 'createdAt');
    const errors = (query: Record<string, string>): string[] =>
      validateSync(plainToInstance(Query, query) as object).map((error) => error.property);

    it('accepts page mode and cursor mode', () => {
      expect(errors({ page: '2', pageSize: '10', sort: 'name', order: 'asc' })).toEqual([]);
      expect(errors({ limit: '10' })).toEqual([]);
    });

    it('refuses page with cursor or limit, and page-mode fields without page', () => {
      expect(errors({ page: '1', cursor: 'abc' })).toEqual(['page']);
      expect(errors({ page: '1', limit: '5' })).toEqual(['page']);
      expect(errors({ pageSize: '10', sort: 'name', order: 'asc' })).toEqual([
        'pageSize',
        'sort',
        'order',
      ]);
    });

    it('refuses an unknown sort or order', () => {
      expect(errors({ page: '1', sort: 'email' })).toEqual(['sort']);
      expect(errors({ page: '1', order: 'up' })).toEqual(['order']);
    });

    it('is created once per sort enum', () => {
      expect(PageNumberQueryOf(SORTS, 'UnitTestSort', 'createdAt')).toBe(Query);
    });
  });
});

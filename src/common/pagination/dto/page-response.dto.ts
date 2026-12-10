import { type Type as ClassType } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Page } from '../types';

const pageClasses = new Map<ClassType<unknown>, ClassType<Page<unknown>>>();
const numberedItems = new Set<ClassType<unknown>>();

/** Options of `PageResponseOf()`. */
export interface PageResponseOptions {
  /** The list also has page mode (ADR 0005): document `page`, `pageSize` and `totalPages`. */
  readonly pageNumbers?: boolean;
}

/**
 * Documents page mode's `page`, `pageSize` and `totalPages` (ADR 0005) on a list's response
 * class, after its own properties: present only when the request sent `page`.
 */
export function decoratePageNumbers(target: ClassType<unknown>): void {
  const presence = 'Page mode only: present when the request sent `page`.';
  ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    nullable: false,
    example: 2,
    description: `The page answered, from 1. ${presence}`,
  })(target.prototype as object, 'page');
  ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    nullable: false,
    example: 25,
    description: `Rows per page. ${presence}`,
  })(target.prototype as object, 'pageSize');
  ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    nullable: false,
    example: 4,
    description: `\`ceil(total / pageSize)\`; 0 when nothing matches. ${presence}`,
  })(target.prototype as object, 'totalPages');
}

/**
 * The response DTO of a list: `{ items, nextCursor, total }` with `items` typed as `Item`, plus
 * `page`, `pageSize` and `totalPages` with `{ pageNumbers: true }` (an admin table, ADR 0005).
 * The class is named `<Item>Page` (for example `BookingSummaryPage`), which becomes its OpenAPI
 * schema name, and is created once per item class.
 *
 * @example @ApiOkResponse({ type: PageResponseOf(BookingSummary) })
 */
export function PageResponseOf<Item>(
  item: ClassType<Item>,
  options: PageResponseOptions = {},
): ClassType<Page<Item>> {
  const existing = pageClasses.get(item);
  if (existing) {
    if (numberedItems.has(item) !== (options.pageNumbers ?? false)) {
      throw new Error(`PageResponseOf(${item.name}) was already created with other options`);
    }
    return existing as ClassType<Page<Item>>;
  }

  class PageResponse implements Page<Item> {
    @ApiProperty({
      type: () => item,
      isArray: true,
      nullable: false,
      description: 'This page, in list order. Empty when nothing matches.',
    })
    items!: Item[];

    @ApiProperty({
      type: String,
      nullable: true,
      example: 'WyIyMDI2LTEwLTE2VDE5OjMwOjAwKzAzOjAwIiw0Ml0',
      description: 'Pass as `cursor` to get the next page; null on the last page.',
    })
    nextCursor!: string | null;

    @ApiProperty({
      type: 'integer',
      minimum: 0,
      nullable: false,
      example: 42,
      description: 'How many items the whole list has, with the same filters.',
    })
    total!: number;
  }
  Object.defineProperty(PageResponse, 'name', { value: `${item.name}Page` });
  if (options.pageNumbers) {
    decoratePageNumbers(PageResponse);
    numberedItems.add(item);
  }
  pageClasses.set(item, PageResponse);
  return PageResponse;
}

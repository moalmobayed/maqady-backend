import { type Type as ClassType } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateBy,
  type ValidationArguments,
} from 'class-validator';
import { SORT_ORDERS } from '../enums';
import {
  DEFAULT_PAGE_NUMBER_SIZE,
  DEFAULT_SORT_ORDER,
  MAX_PAGE_NUMBER,
  MAX_PAGE_SIZE,
} from '../pagination.constants';
import type { PageNumberQueryInput, SortOrder } from '../types';
import { PageQuery } from './page-query.dto';

/** A query object, as class-validator hands it to a constraint. */
type QueryObject = Readonly<Record<string, unknown>>;

/**
 * `?page=&pageSize=&sort=&order=` (ADR 0005) on an admin table's list, beside `?cursor=&limit=`
 * (`PageQuery`), which it extends: the list's query DTO extends
 * `PageNumberQueryOf(SORTS, 'AdminBookingSort', 'createdAt')` and adds its own filters.
 *
 * - Without `page` the list is cursor-paged exactly as before; `pageSize`, `sort` and `order`
 *   are then `VALIDATION_FAILED` (cursor mode keeps the list's own order).
 * - With `page`, `cursor` and `limit` are `VALIDATION_FAILED` (on `page`).
 *
 * One class per sort enum (`enumName`), created once.
 */
export function PageNumberQueryOf<S extends string>(
  sorts: readonly S[],
  enumName: string,
  defaultSort: S,
): ClassType<PageQuery & PageNumberQueryInput<S>> {
  const existing = queryClasses.get(enumName);
  if (existing) return existing as ClassType<PageQuery & PageNumberQueryInput<S>>;

  class PageNumberQuery extends PageQuery implements PageNumberQueryInput<S> {
    @ApiPropertyOptional({
      type: 'integer',
      nullable: false,
      minimum: 1,
      maximum: MAX_PAGE_NUMBER,
      example: 2,
      description:
        'Page mode: the page to answer, from 1. The answer adds `page`, `pageSize` and `totalPages` (`nextCursor` is null); a page past the last one has no items and the real `total`. Not with `cursor` or `limit`.',
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(MAX_PAGE_NUMBER)
    @NotWith(['cursor', 'limit'])
    page?: number;

    @ApiPropertyOptional({
      type: 'integer',
      nullable: false,
      minimum: 1,
      maximum: MAX_PAGE_SIZE,
      default: DEFAULT_PAGE_NUMBER_SIZE,
      example: DEFAULT_PAGE_NUMBER_SIZE,
      description: `Page mode only (needs \`page\`): rows per page, 1 to ${MAX_PAGE_SIZE}. Default ${DEFAULT_PAGE_NUMBER_SIZE}.`,
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(MAX_PAGE_SIZE)
    @NeedsPage()
    pageSize?: number;

    @ApiPropertyOptional({
      enum: sorts,
      enumName,
      nullable: false,
      default: defaultSort,
      example: defaultSort,
      description: `Page mode only (needs \`page\`): the column to sort by. Default \`${defaultSort}\`. Ties are broken by id, in the same direction.`,
    })
    @IsOptional()
    @IsIn(sorts)
    @NeedsPage()
    sort?: S;

    @ApiPropertyOptional({
      enum: SORT_ORDERS,
      enumName: 'SortOrder',
      nullable: false,
      default: DEFAULT_SORT_ORDER,
      example: DEFAULT_SORT_ORDER,
      description: `Page mode only (needs \`page\`): \`asc\` or \`desc\`. Default \`${DEFAULT_SORT_ORDER}\`. Empty values sort last either way.`,
    })
    @IsOptional()
    @IsIn(SORT_ORDERS)
    @NeedsPage()
    order?: SortOrder;
  }
  Object.defineProperty(PageNumberQuery, 'name', { value: `${enumName}Query` });
  queryClasses.set(enumName, PageNumberQuery);
  return PageNumberQuery;
}

const queryClasses = new Map<string, ClassType<unknown>>();

/** Refuses the property when any of `others` is sent too. */
function NotWith(others: readonly string[]): PropertyDecorator {
  return ValidateBy({
    name: 'notWith',
    constraints: [others],
    validator: {
      validate: (_value: unknown, args?: ValidationArguments) =>
        others.every((other) => (args?.object as QueryObject)[other] === undefined),
      defaultMessage: (args?: ValidationArguments) =>
        `${args?.property ?? 'value'} can't be sent with ${others.join(' or ')}`,
    },
  });
}

/** Refuses the property unless `page` is sent: it belongs to page mode. */
function NeedsPage(): PropertyDecorator {
  return ValidateBy({
    name: 'needsPage',
    validator: {
      validate: (_value: unknown, args?: ValidationArguments) =>
        (args?.object as QueryObject).page !== undefined,
      defaultMessage: (args?: ValidationArguments) =>
        `${args?.property ?? 'value'} needs page; cursor mode keeps the list's own order`,
    },
  });
}

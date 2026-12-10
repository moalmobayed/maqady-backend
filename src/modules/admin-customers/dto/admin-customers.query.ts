import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength, NotContains } from 'class-validator';
import { PageNumberQueryOf } from '../../../common/pagination/dto/page-number-query.dto';
import {
  CUSTOMER_SEARCH_MAX_LENGTH,
  CUSTOMER_SEARCH_MIN_LENGTH,
  DEFAULT_ADMIN_CUSTOMER_SORT,
  NUL_CHARACTER,
} from '../../customers/customers.constants';
import { ADMIN_CUSTOMER_SORTS, CUSTOMER_STATUSES } from '../../customers/enums';
import { IsCinemaDate } from '../../showtimes/dto/showtime.validators';
import type { CustomerStatus } from '../../customers/types';

/**
 * `GET /admin/customers?q=&status=&dateFrom=&dateTo=&cursor=&limit=` (PRD A7 search and status
 * filter, and the sign-up period), or `&page=&pageSize=&sort=&order=` in page mode (ADR 0005).
 * Every filter is optional and they combine (AND).
 */
export class AdminCustomersQuery extends PageNumberQueryOf(
  ADMIN_CUSTOMER_SORTS,
  'AdminCustomerSort',
  DEFAULT_ADMIN_CUSTOMER_SORT,
) {
  @ApiPropertyOptional({
    type: String,
    nullable: false,
    minLength: CUSTOMER_SEARCH_MIN_LENGTH,
    maxLength: CUSTOMER_SEARCH_MAX_LENGTH,
    example: 'layla',
    description: `Search, ${CUSTOMER_SEARCH_MIN_LENGTH} to ${CUSTOMER_SEARCH_MAX_LENGTH} characters (surrounding spaces dropped), matched case-insensitively anywhere in the customer's name, email or phone ("Name, email or phone"). An Egyptian mobile typed locally (\`01012345678\`) also finds its stored \`+201012345678\`. \`%\` and \`_\` match only themselves.`,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(CUSTOMER_SEARCH_MIN_LENGTH)
  @MaxLength(CUSTOMER_SEARCH_MAX_LENGTH)
  @NotContains(NUL_CHARACTER, { message: 'q must not contain a NUL character' })
  q?: string;

  @ApiPropertyOptional({
    enum: CUSTOMER_STATUSES,
    enumName: 'CustomerStatus',
    nullable: false,
    example: 'blocked',
    description: 'The status radio: only `active` or only `blocked` customers. Omit for All.',
  })
  @IsOptional()
  @IsIn(CUSTOMER_STATUSES)
  status?: CustomerStatus;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: false,
    example: '2026-10-01',
    description:
      'Accounts created on or after this cinema date (`YYYY-MM-DD`; a cinema day runs from 06:00 to 06:00 Cairo time). With `dateTo` for a range; both the same date for one day.',
  })
  @IsOptional()
  @IsCinemaDate()
  dateFrom?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: false,
    example: '2026-10-31',
    description:
      'Accounts created on or before this cinema date (inclusive: until 06:00 the next morning). Not before `dateFrom`.',
  })
  @IsOptional()
  @IsCinemaDate()
  dateTo?: string;
}

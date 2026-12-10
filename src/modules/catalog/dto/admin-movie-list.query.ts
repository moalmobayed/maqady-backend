import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { PageNumberQueryOf } from '../../../common/pagination/dto/page-number-query.dto';
import {
  DEFAULT_ADMIN_MOVIE_SORT,
  MAX_SEARCH_LENGTH,
  MIN_SEARCH_LENGTH,
} from '../catalog.constants';
import { ADMIN_MOVIE_SORTS, MOVIE_STATUSES } from '../enums';
import type { MovieStatus } from '../types';
import { Trim } from './catalog.validators';

/** `GET /admin/movies?q=&status=&cursor=&limit=`, or `&page=&pageSize=&sort=&order=` (ADR 0005). */
export class AdminMovieListQuery extends PageNumberQueryOf(
  ADMIN_MOVIE_SORTS,
  'AdminMovieSort',
  DEFAULT_ADMIN_MOVIE_SORT,
) {
  @ApiPropertyOptional({
    type: String,
    minLength: MIN_SEARCH_LENGTH,
    maxLength: MAX_SEARCH_LENGTH,
    example: 'lighth',
    description:
      'Search: movies whose title, or the name of a credited person, contains this text (case-insensitive). 2 to 100 characters after trimming.',
  })
  @Trim()
  @IsOptional()
  @IsString()
  @Length(MIN_SEARCH_LENGTH, MAX_SEARCH_LENGTH)
  q?: string;

  @ApiPropertyOptional({
    enum: MOVIE_STATUSES,
    enumName: 'CatalogMovieStatus',
    example: 'draft',
    description: 'Only movies in this status. `statusCounts` ignores it.',
  })
  @IsOptional()
  @IsIn(MOVIE_STATUSES)
  status?: MovieStatus;
}

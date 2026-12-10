import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageNumberQueryOf } from '../../../common/pagination/dto/page-number-query.dto';
import { THEATER_SORTS, THEATER_STATUSES } from '../enums';
import { DEFAULT_THEATER_SORT } from '../theaters.constants';
import type { TheaterStatus } from '../types';

/** `GET /admin/theaters?status=&cursor=&limit=`, or `&page=&pageSize=&sort=&order=` (ADR 0005). */
export class TheaterListQuery extends PageNumberQueryOf(
  THEATER_SORTS,
  'TheaterSort',
  DEFAULT_THEATER_SORT,
) {
  @ApiPropertyOptional({
    enum: THEATER_STATUSES,
    enumName: 'TheaterStatus',
    nullable: false,
    example: 'active',
    description: 'Only theaters in this status.',
  })
  @IsOptional()
  @IsIn(THEATER_STATUSES)
  status?: TheaterStatus;
}

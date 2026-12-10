import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { STAFF_ROLES } from '../../../common/auth/enums';
import type { StaffRole } from '../../../common/auth/types';
import { PageNumberQueryOf } from '../../../common/pagination/dto/page-number-query.dto';
import { STAFF_SORTS, STAFF_STATUSES } from '../enums';
import { DEFAULT_STAFF_SORT } from '../staff.constants';
import type { StaffStatus } from '../types';

/** `GET /admin/staff?role=&status=&cursor=&limit=`, or `&page=&pageSize=&sort=&order=` (ADR 0005). */
export class StaffListQuery extends PageNumberQueryOf(
  STAFF_SORTS,
  'StaffSort',
  DEFAULT_STAFF_SORT,
) {
  @ApiPropertyOptional({
    enum: STAFF_ROLES,
    enumName: 'StaffRole',
    nullable: false,
    example: 'box_office',
    description: 'Only members of this role.',
  })
  @IsOptional()
  @IsIn(STAFF_ROLES)
  role?: StaffRole;

  @ApiPropertyOptional({
    enum: STAFF_STATUSES,
    enumName: 'StaffStatus',
    nullable: false,
    example: 'active',
    description: 'Only members in this status.',
  })
  @IsOptional()
  @IsIn(STAFF_STATUSES)
  status?: StaffStatus;
}

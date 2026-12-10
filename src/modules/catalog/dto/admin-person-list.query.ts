import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { PageNumberQueryOf } from '../../../common/pagination/dto/page-number-query.dto';
import {
  DEFAULT_ADMIN_PERSON_SORT,
  MAX_SEARCH_LENGTH,
  MIN_SEARCH_LENGTH,
} from '../catalog.constants';
import { ADMIN_PERSON_SORTS, ROLE_GROUPS } from '../enums';
import type { RoleGroup } from '../types';
import { Trim } from './catalog.validators';

/**
 * `GET /admin/people?q=&roleGroup=&cursor=&limit=`, or `&page=&pageSize=&sort=&order=` (ADR 0005).
 */
export class AdminPersonListQuery extends PageNumberQueryOf(
  ADMIN_PERSON_SORTS,
  'AdminPersonSort',
  DEFAULT_ADMIN_PERSON_SORT,
) {
  @ApiPropertyOptional({
    type: String,
    minLength: MIN_SEARCH_LENGTH,
    maxLength: MAX_SEARCH_LENGTH,
    example: 'fahm',
    description: 'People whose name contains this text (case-insensitive), 2 to 100 characters.',
  })
  @Trim()
  @IsOptional()
  @IsString()
  @Length(MIN_SEARCH_LENGTH, MAX_SEARCH_LENGTH)
  q?: string;

  @ApiPropertyOptional({
    enum: ROLE_GROUPS,
    enumName: 'RoleGroup',
    example: 'actors',
    description:
      'Actors (actor, voice), Directors, Writers or Crew (producer, cinematographer, composer): people with a role in the group, set on them or from a credit.',
  })
  @IsOptional()
  @IsIn(ROLE_GROUPS)
  roleGroup?: RoleGroup;
}

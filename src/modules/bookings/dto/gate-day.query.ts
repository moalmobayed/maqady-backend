import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/** `GET /admin/scans/today?theaterId=`: the theater the scanner stands in. */
export class GateDayQuery {
  @ApiProperty({
    type: 'integer',
    nullable: false,
    minimum: 1,
    example: 3,
    description: 'The theater the entrance belongs to. An unknown theater is `NOT_FOUND`.',
  })
  @Type(() => Number)
  @IsInt({ message: 'theaterId must be a positive integer' })
  @Min(1, { message: 'theaterId must be a positive integer' })
  @Max(Number.MAX_SAFE_INTEGER, { message: 'theaterId must be a positive integer' })
  theaterId!: number;
}

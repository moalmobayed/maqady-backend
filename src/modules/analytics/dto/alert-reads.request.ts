import { ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';
import { ALERT_KEY_PATTERN, MAX_ALERT_READ_KEYS } from '../analytics.constants';

/** `POST /admin/alert-reads`: mark some alerts read (one clicked), or every current one. */
@ApiSchema({ name: 'AlertReadsRequest' })
export class AlertReadsRequest {
  @ApiPropertyOptional({
    type: String,
    isArray: true,
    nullable: false,
    minItems: 1,
    maxItems: MAX_ALERT_READ_KEYS,
    example: ['failed-payments:2026-10-16:6', 'low-sales:theater-3:2026-10-16'],
    description: `The \`key\`s to mark read, 1 to ${MAX_ALERT_READ_KEYS}, as \`GET /admin/alerts\` gave them. Omit to mark every alert current at this call read ("Mark all as read"), including one that appeared after the panel was drawn; send the panel's keys to mark only what it shows. A key that is not a current alert any more is ignored.`,
  })
  // Omitted means every current alert; a sent `null` is refused, not read as "none" or "all".
  @ValidateIf((_: object, value: unknown) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ALERT_READ_KEYS)
  @IsString({ each: true })
  @Matches(ALERT_KEY_PATTERN, {
    each: true,
    message: 'each key must be an alert key such as low-sales:81',
  })
  keys?: string[];
}

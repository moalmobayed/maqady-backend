import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength } from 'class-validator';
import { ID_OR_SLUG_PATTERN, SLUG_MAX_LENGTH } from '../../../common/slugs/slugs.constants';

/** A public page's `{idOrSlug}`: `/movies/the-blue-elephant`, or `/movies/42`. */
export class IdOrSlugParams {
  @ApiProperty({
    type: 'string',
    maxLength: SLUG_MAX_LENGTH,
    example: 'the-blue-elephant',
    description:
      "The current slug, an old slug (after a rename) or the id. Letters are matched lowercase. Compare the response's `slug` with it and redirect to the current one.",
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase() : value,
  )
  @IsString()
  @MaxLength(SLUG_MAX_LENGTH)
  @Matches(ID_OR_SLUG_PATTERN, { message: 'id must be an id or a slug' })
  id!: string;
}

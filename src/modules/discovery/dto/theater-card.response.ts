import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { ImageResponse } from '../../media/dto/image.response';
import { OpenStateResponse } from '../../theaters/dto/open-state.response';
import { TheaterPhoneResponse } from '../../theaters/dto/theater-phone.response';
import { FACILITIES } from '../../theaters/enums';
import { POSTAL_CODE_PATTERN } from '../../theaters/theaters.constants';
import type { Facility } from '../../theaters/types';

/**
 * The enum options of a facility (contract `Facility`, published by U4b; `prayer_room` added by
 * #29).
 */
export const FACILITY_ENUM = { enum: FACILITIES, enumName: 'Facility' } as const;

/** A theater card (contract `TheaterCard`): "Our cinemas" on the home page. */
@ApiSchema({ name: 'TheaterCard' })
export class TheaterCardResponse {
  @ApiProperty({ type: 'integer', example: 1, description: 'Theater id.' })
  id!: number;

  @ApiPropertyOptional({
    type: String,
    nullable: false,
    example: 'cairo-festival-city',
    description:
      "The theater's slug, the address of its page (`/theaters/{slug}`). It follows the name; an old slug still finds the theater, so link with this one. Optional in the home-page contract (added after it, so additive); always sent by this API.",
  })
  slug?: string;

  @ApiProperty({ type: String, example: 'Maqady Zamalek', description: 'Name.' })
  name!: string;

  @ApiProperty({ type: String, example: 'Zamalek', description: 'District or area.' })
  district!: string;

  @ApiProperty({ type: String, example: 'Cairo', description: 'City.' })
  city!: string;

  @ApiProperty({
    type: String,
    example: '26 July Street, Zamalek',
    description: 'Street address.',
  })
  address!: string;

  // Optional in the schema only: it joined the home-page contract after it was agreed (#29), so
  // it is additive there. This API always sends it.
  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    pattern: POSTAL_CODE_PATTERN.source,
    example: '11211',
    description:
      'The postal code, 5 digits, shown with the city ("Cairo 11211"); null when the theater has none. Always sent by this API.',
  })
  postalCode?: string | null;

  @ApiProperty({
    type: () => ImageResponse,
    nullable: true,
    description: 'Cover photo, or null when none is set',
  })
  cover!: ImageResponse | null;

  @ApiProperty({
    type: () => OpenStateResponse,
    description: 'Open now, and until when; or when it opens next.',
  })
  openState!: OpenStateResponse;

  @ApiProperty({
    type: () => TheaterPhoneResponse,
    nullable: true,
    description: 'Null when the theater hides its contacts from the website',
  })
  mainPhone!: TheaterPhoneResponse | null;

  @ApiProperty({
    example: true,
    description:
      'Whether the theater sells tickets now: false while its sales are paused (it stays listed, with no showtimes to book).',
  })
  salesOpen!: boolean;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 6,
    description: 'How many halls the theater has open to customers (active halls).',
  })
  hallCount!: number;

  @ApiProperty({
    ...FACILITY_ENUM,
    isArray: true,
    example: ['wheelchair_access', 'valet_parking', 'cafe_bar'],
    description: "All of the theater's facilities; the design shows up to 3 on this page",
  })
  facilities!: Facility[];
}

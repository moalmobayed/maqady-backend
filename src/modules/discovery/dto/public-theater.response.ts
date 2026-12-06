import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { ImageResponse } from '../../media/dto/image.response';
import { DayHoursResponse } from '../../theaters/dto/day-hours.response';
import { OpenStateResponse } from '../../theaters/dto/open-state.response';
import { SpecialDateResponse } from '../../theaters/dto/special-date.response';
import { TheaterPhoneResponse } from '../../theaters/dto/theater-phone.response';
import { TodayHoursResponse } from '../../theaters/dto/today-hours.response';
import { PHONE_NUMBER_PATTERN, POSTAL_CODE_PATTERN } from '../../theaters/theaters.constants';
import { HALL_FORMATS } from '../../halls/enums';
import { SCREEN_METERS_LIMITS } from '../../halls/halls.constants';
import type { HallFormat } from '../../halls/types';
import type { Facility } from '../../theaters/types';
import { FACILITY_ENUM, TheaterCardResponse } from './theater-card.response';

/** A card of the Theaters page and its map (PRD C4): the home card plus location and hours. */
@ApiSchema({ name: 'PublicTheaterListItem' })
export class PublicTheaterListItemResponse extends TheaterCardResponse {
  @ApiProperty({ type: Number, example: 30.0609, description: 'Latitude, for the map.' })
  latitude!: number;

  @ApiProperty({ type: Number, example: 31.2197, description: 'Longitude, for the map.' })
  longitude!: number;

  @ApiProperty({
    type: () => TodayHoursResponse,
    description: "Today's hours (the cinema day), including a special date's.",
  })
  today!: TodayHoursResponse;

  @ApiProperty({
    type: () => [DayHoursResponse],
    description: 'The weekly hours, Monday (1) to Sunday (7).',
  })
  weeklyHours!: DayHoursResponse[];
}

/** `GET /theaters`: one page of theater cards. */
@ApiSchema({ name: 'PublicTheaterPage' })
export class PublicTheaterPageResponse {
  @ApiProperty({
    type: () => [PublicTheaterListItemResponse],
    description: 'This page, alphabetical. Empty when nothing matches.',
  })
  items!: PublicTheaterListItemResponse[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Pass as `cursor` to get the next page; null on the last page.',
  })
  nextCursor!: string | null;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 5,
    description: 'How many theaters match.',
  })
  total!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 25,
    description:
      'How many active halls the matching theaters have in all ("25 HALLS" next to `total`): the sum of `hallCount` over every theater that matches `openNow` and `parking`, whatever the page.',
  })
  totalHalls!: number;
}

/** A hall's screen size, "22.1m x 12.3m" (#29 P4). */
@ApiSchema({ name: 'HallScreen' })
export class HallScreenResponse {
  @ApiProperty({
    type: Number,
    minimum: SCREEN_METERS_LIMITS.min,
    maximum: SCREEN_METERS_LIMITS.max,
    example: 22.1,
    description: 'Width in metres, at most 2 decimals: the "22.1m" of "22.1m x 12.3m".',
  })
  widthMeters!: number;

  @ApiProperty({
    type: Number,
    minimum: SCREEN_METERS_LIMITS.min,
    maximum: SCREEN_METERS_LIMITS.max,
    example: 12.3,
    description: 'Height in metres, at most 2 decimals: the "12.3m".',
  })
  heightMeters!: number;
}

/**
 * An active hall of a theater page (PRD C5 "Hall 3 · 186 seats · 4 wheelchair spaces"), with
 * its projection format and screen size (#29 P4).
 */
@ApiSchema({ name: 'PublicHall' })
export class PublicHallResponse {
  @ApiProperty({ type: 'integer', example: 3, description: 'Hall id.' })
  id!: number;

  @ApiProperty({ type: String, example: 'Hall 3', description: 'Name.' })
  name!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    example: 186,
    description: 'Seats in its layout, wheelchair spaces included, gaps not.',
  })
  seatCount!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 4,
    description: 'Wheelchair spaces among them.',
  })
  wheelchairCount!: number;

  @ApiProperty({
    enum: HALL_FORMATS,
    enumName: 'HallFormat',
    nullable: false,
    example: 'dolby_atmos',
    description:
      'Its projection format, shown beside the hall name: `standard` (Standard), `vip` (VIP), `imax` (IMAX), `dolby_atmos` (Dolby Atmos), `4dx` (4DX), `screenx` (ScreenX), `max` (MAX).',
  })
  format!: HallFormat;

  @ApiProperty({
    type: () => HallScreenResponse,
    nullable: true,
    description: 'Its screen size, shown as "22.1m x 12.3m"; null when not known: show none.',
  })
  screen!: HallScreenResponse | null;
}

/** A gallery photo of a theater page. */
@ApiSchema({ name: 'TheaterGalleryPhoto' })
export class TheaterGalleryPhotoResponse {
  @ApiProperty({ type: 'integer', example: 3, description: 'Photo id.' })
  id!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'The lobby',
    description: 'Caption (also its alt text), or null.',
  })
  caption!: string | null;

  @ApiProperty({ type: () => ImageResponse, description: 'The photo in web sizes.' })
  image!: ImageResponse;
}

/** A theater's page (PRD C5). */
@ApiSchema({ name: 'PublicTheater' })
export class PublicTheaterResponse {
  @ApiProperty({ type: 'integer', example: 1, description: 'Theater id.' })
  id!: number;

  @ApiProperty({
    type: String,
    nullable: false,
    example: 'cairo-festival-city',
    description:
      "The theater's slug, the address of its page (`/theaters/{slug}`). It follows the name; an old slug still finds the theater, so link with this one.",
  })
  slug!: string;

  @ApiProperty({ type: String, example: 'Maqady Zamalek', description: 'Name.' })
  name!: string;

  @ApiProperty({
    type: String,
    example: '26 July Street, Zamalek',
    description: 'Street address.',
  })
  address!: string;

  @ApiProperty({ type: String, example: 'Zamalek', description: 'District or area.' })
  district!: string;

  @ApiProperty({ type: String, example: 'Cairo', description: 'City.' })
  city!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    pattern: POSTAL_CODE_PATTERN.source,
    example: '11211',
    description:
      'Postal code, 5 digits, shown with the city ("Cairo 11211"); null when the theater has none.',
  })
  postalCode!: string | null;

  @ApiProperty({ type: Number, example: 30.0609, description: 'Latitude ("Directions").' })
  latitude!: number;

  @ApiProperty({ type: Number, example: 31.2197, description: 'Longitude ("Directions").' })
  longitude!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Metro: Opera station, 10 minutes on foot',
    description: 'How to get there, or null.',
  })
  transitInfo!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Valet at the main entrance',
    description: 'Parking notes, or null.',
  })
  parkingInfo!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'zamalek@maqady.example',
    description: 'Contact email; null when none is set or the theater hides its contacts.',
  })
  email!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    pattern: PHONE_NUMBER_PATTERN.source,
    example: '+201001234567',
    description:
      'The dedicated WhatsApp number (E.164) for the Contact section; null when none is set or the theater hides its contacts.',
  })
  whatsapp!: string | null;

  @ApiProperty({
    type: String,
    format: 'uri',
    nullable: true,
    example: 'https://wa.me/201001234567',
    description:
      'The link of the WhatsApp button in the header and the Contact section (WhatsApp click-to-chat); null exactly when `whatsapp` is.',
  })
  whatsappUrl!: string | null;

  @ApiProperty({
    type: () => [TheaterPhoneResponse],
    description: 'Phones, the main one first; empty when the theater hides its contacts.',
  })
  phones!: TheaterPhoneResponse[];

  @ApiProperty({
    ...FACILITY_ENUM,
    isArray: true,
    example: ['wheelchair_access', 'valet_parking'],
    description: 'Every facility, in the facility list order.',
  })
  facilities!: Facility[];

  @ApiProperty({
    type: () => ImageResponse,
    nullable: true,
    description: 'Cover photo (16:9), or null when none is set.',
  })
  cover!: ImageResponse | null;

  @ApiProperty({
    type: () => [TheaterGalleryPhotoResponse],
    description: 'Gallery photos in the admin order.',
  })
  photos!: TheaterGalleryPhotoResponse[];

  @ApiProperty({
    type: () => OpenStateResponse,
    description: 'Open now, and until when; or when it opens next.',
  })
  openState!: OpenStateResponse;

  @ApiProperty({
    type: () => TodayHoursResponse,
    description: "Today's hours (the cinema day), including a special date's.",
  })
  today!: TodayHoursResponse;

  @ApiProperty({
    type: () => [DayHoursResponse],
    description: 'The weekly hours, Monday (1) to Sunday (7).',
  })
  weeklyHours!: DayHoursResponse[];

  @ApiProperty({
    type: () => [SpecialDateResponse],
    description:
      "Special dates in the next 7 cinema days (today included), by date; each replaces that day's weekly hours.",
  })
  specialDates!: SpecialDateResponse[];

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
    description: 'How many halls the theater has open to customers (`halls.length`).',
  })
  hallCount!: number;

  @ApiProperty({
    type: () => [PublicHallResponse],
    description: 'Its active halls, by name.',
  })
  halls!: PublicHallResponse[];
}

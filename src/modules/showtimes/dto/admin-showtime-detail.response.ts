import { ApiProperty, OmitType } from '@nestjs/swagger';
import { MoneyResponse } from '../../../common/money/dto/money-response.dto';
import { ImageResponse } from '../../media/dto/image.response';
import { THEATER_STATUSES } from '../../theaters/enums';
import type { TheaterStatus } from '../../theaters/types';
import { CHECK_RESULTS } from '../enums';
import type { CheckResult } from '../types';
import { AdminShowtimeResponse, ShowtimeMovieRefResponse } from './admin-showtime.response';

/** The theater of a showtime. */
export class ShowtimeTheaterRefResponse {
  @ApiProperty({ type: 'integer', example: 1, description: 'Theater id.' })
  id!: number;

  @ApiProperty({ type: String, nullable: false, example: 'Zamalek Cinema', description: 'Name.' })
  name!: string;

  @ApiProperty({
    enum: THEATER_STATUSES,
    enumName: 'TheaterStatus',
    nullable: false,
    example: 'active',
    description: 'Customers see showtimes of `active` theaters only.',
  })
  status!: TheaterStatus;
}

/** The movie of the manage panel: the showtime's movie with its poster. */
export class ShowtimeDetailMovieResponse extends ShowtimeMovieRefResponse {
  @ApiProperty({
    type: () => ImageResponse,
    nullable: true,
    description: "The movie's poster for the panel's header; null when it has none.",
  })
  poster!: ImageResponse | null;
}

/** One "Move start time" choice of the manage panel. */
export class MoveOptionResponse {
  @ApiProperty({
    type: 'integer',
    example: -15,
    description: 'Minutes from the current start: -30, -15, +15, +30 or +60.',
  })
  offsetMinutes!: number;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: false,
    example: '2026-10-15',
    description:
      'The cinema date of the new start: send it with `startTime` to `PATCH /admin/showtimes/{id}` (a move past 06:00 changes it).',
  })
  cinemaDate!: string;

  @ApiProperty({
    type: String,
    nullable: false,
    example: '14:15',
    description: 'Cairo wall clock of the new start, `HH:mm`.',
  })
  startTime!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: false,
    example: '2026-10-15T14:15:00+03:00',
    description: 'The new start, Cairo offset.',
  })
  startsAt!: string;

  @ApiProperty({
    enum: CHECK_RESULTS,
    enumName: 'ShowtimeCheckResult',
    nullable: false,
    example: 'available',
    description:
      'The check a move to this start would fail first, as in `POST /admin/showtime-checks` (the showtime itself left out of the conflicts); `available` when it would succeed. Show the others disabled.',
  })
  result!: CheckResult;
}

/** `GET /admin/showtimes/{id}`: the manage panel (a showtime whose movie carries its poster). */
export class AdminShowtimeDetailResponse extends OmitType(AdminShowtimeResponse, [
  'movie',
] as const) {
  @ApiProperty({
    type: () => ShowtimeDetailMovieResponse,
    description: 'The movie, with its poster.',
  })
  movie!: ShowtimeDetailMovieResponse;

  @ApiProperty({ type: () => ShowtimeTheaterRefResponse, description: 'The theater.' })
  theater!: ShowtimeTheaterRefResponse;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 64,
    description: 'Its Confirmed and Completed bookings ("View 64 bookings").',
  })
  bookingCount!: number;

  @ApiProperty({
    type: () => MoneyResponse,
    description: "The total of those bookings (the panel's Revenue), before any refund.",
  })
  revenue!: MoneyResponse;

  @ApiProperty({
    type: () => MoveOptionResponse,
    isArray: true,
    nullable: false,
    description:
      'The "Move start time" choices, by offset: empty unless the showtime can be moved (`movable`) and its movie and hall still allow scheduling.',
  })
  moveOptions!: MoveOptionResponse[];
}

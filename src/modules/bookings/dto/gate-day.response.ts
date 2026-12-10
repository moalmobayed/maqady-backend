import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { THEATER_STATUSES } from '../../theaters/enums';
import type { TheaterStatus } from '../../theaters/types';
import { StaffRefResponse } from './admin-payment.response';
import { BookingShowtimeResponse, NamedRefResponse } from './booking-showtime.response';

/** One of the theater's showtimes today on the Scan tickets screen ("Checking tickets for"). */
@ApiSchema({ name: 'GateShowtime' })
export class GateShowtimeResponse extends BookingShowtimeResponse {
  @ApiProperty({
    type: String,
    nullable: false,
    pattern: '^\\d{2}:\\d{2}$',
    example: '19:30',
    description: 'The start as a Cairo wall-clock time, `HH:mm`.',
  })
  startTime!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: false,
    example: '2026-10-16T18:30:00+03:00',
    description: 'When scanning opens for it (Cairo time): 60 minutes before the start.',
  })
  scanOpensAt!: string;

  @ApiProperty({
    type: 'integer',
    nullable: false,
    minimum: 0,
    example: 141,
    description: 'Seats of its Confirmed and Completed bookings ("of 141 tickets sold").',
  })
  seatsSold!: number;

  @ApiProperty({
    type: 'integer',
    nullable: false,
    minimum: 0,
    example: 52,
    description:
      'Seats of those bookings already checked in at the entrance ("Admitted"). One scan admits every seat of a booking.',
  })
  seatsAdmitted!: number;
}

/** A booking admitted at the entrance (the screen's Recent scans). */
@ApiSchema({ name: 'GateCheckIn' })
export class GateCheckInResponse {
  @ApiProperty({
    type: String,
    nullable: false,
    pattern: '^MQ-[2-9A-HJKMNP-Z]{6}$',
    example: 'MQ-7K3P9Q',
    description: 'Booking reference.',
  })
  reference!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: false,
    example: '2026-10-16T19:12:40+03:00',
    description: 'When it was admitted (Cairo time).',
  })
  checkedInAt!: string;

  @ApiProperty({
    type: String,
    isArray: true,
    nullable: false,
    example: ['F7', 'F8'],
    description: 'The seat labels.',
  })
  seats!: string[];

  @ApiProperty({
    type: 'integer',
    nullable: false,
    minimum: 1,
    maximum: 8,
    example: 2,
    description: 'How many people it admitted.',
  })
  seatCount!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Karim Mostafa',
    description: 'The name on the booking; null for a walk-in.',
  })
  contactName!: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: false,
    example: 412,
    description: 'Its showtime: one of `showtimes`.',
  })
  showtimeId!: number;

  @ApiProperty({
    type: () => StaffRefResponse,
    nullable: true,
    description: 'Who scanned it; null when that member no longer exists.',
  })
  scannedBy!: StaffRefResponse | null;
}

/** `GET /admin/scans/today` (design §7.9): what the Scan tickets screen shows around the scanner. */
@ApiSchema({ name: 'GateDay' })
export class GateDayResponse {
  @ApiProperty({
    type: () => NamedRefResponse,
    nullable: false,
    description: 'The theater the entrance belongs to.',
  })
  theater!: NamedRefResponse;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: false,
    example: '2026-10-16',
    description: 'The cinema date now (a cinema day runs 06:00 to 06:00 Cairo time).',
  })
  cinemaDate!: string;

  @ApiProperty({
    type: () => GateShowtimeResponse,
    isArray: true,
    nullable: false,
    description:
      "The theater's scheduled showtimes that cinema date, by start (cancelled ones are left out), each with seats sold and admitted.",
  })
  showtimes!: GateShowtimeResponse[];

  @ApiProperty({
    type: () => GateCheckInResponse,
    isArray: true,
    nullable: false,
    description:
      'The latest 20 bookings admitted for those showtimes, newest first. Refused scans are not stored, so they are not here.',
  })
  recent!: GateCheckInResponse[];
}

/** A theater the scanner can stand in ("Cinema"). */
@ApiSchema({ name: 'GateTheater' })
export class GateTheaterResponse {
  @ApiProperty({ type: 'integer', nullable: false, example: 3, description: 'Theater id.' })
  id!: number;

  @ApiProperty({
    type: String,
    nullable: false,
    example: 'Maqady Zamalek',
    description: 'Theater name.',
  })
  name!: string;

  @ApiProperty({
    enum: THEATER_STATUSES,
    enumName: 'TheaterStatus',
    nullable: false,
    example: 'active',
    description:
      '`active` or `sales_paused`: a paused theater sells nothing new, but its sold tickets are still scanned.',
  })
  status!: TheaterStatus;
}

/** `GET /admin/scans/theaters`: every published theater, by name. */
@ApiSchema({ name: 'GateTheaterList' })
export class GateTheaterListResponse {
  @ApiProperty({
    type: () => GateTheaterResponse,
    isArray: true,
    nullable: false,
    description:
      'Every published theater (never a draft), by name. Not paged: a short, bounded list.',
  })
  items!: GateTheaterResponse[];
}

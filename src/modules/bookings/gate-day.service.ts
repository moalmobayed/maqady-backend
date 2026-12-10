import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/time/clock';
import { cairoWallClockOf, cinemaDateOf, subtractFromInstant } from '../../common/time/time';
import { ShowtimeReadService } from '../showtimes/showtime-read.service';
import { TheaterReadService } from '../theaters/theater-read.service';
import { BookingShowtimeService } from './booking-showtime.service';
import { GATE_RECENT_CHECK_INS, SCAN_OPENS_MINUTES_BEFORE_START } from './bookings.constants';
import { BookingsRepository } from './bookings.repository';
import { StaffRefsService } from './staff-refs.service';
import type { BookingSeatRow, GateCheckIn, GateDay, GateShowtime, GateTheater } from './types';

/**
 * The Scan tickets screen's day (design §7.9; PRD "Scan tickets"): for the theater the scanner
 * stands in, its scheduled showtimes on the cinema date now, each with the seats sold and the
 * seats already admitted, and the latest check-ins. A fixed number of queries whatever the
 * number of showtimes or bookings.
 */
@Injectable()
export class GateDayService {
  constructor(
    private readonly theaterReads: TheaterReadService,
    private readonly showtimes: ShowtimeReadService,
    private readonly headers: BookingShowtimeService,
    private readonly bookings: BookingsRepository,
    private readonly staffRefs: StaffRefsService,
    private readonly clock: Clock,
  ) {}

  /** The theaters a scanner can stand in: every published one (active or paused), by name. */
  async theaters(): Promise<GateTheater[]> {
    const published = await this.theaterReads.listPublished();
    return published
      .map((theater) => ({ id: theater.id, name: theater.name, status: theater.status }))
      .sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
  }

  async today(theaterId: number): Promise<GateDay> {
    const theater = await this.theaterReads.findById(theaterId);
    if (!theater) throw new AppError('NOT_FOUND');
    const cinemaDate = cinemaDateOf(this.clock.now());

    const views = await this.showtimes.listScheduled({
      from: cinemaDate,
      to: cinemaDate,
      theaterIds: [theaterId],
    });
    const ids = views.map((view) => view.id);
    const headers = await this.headers.headersOf(ids);
    const counts = await this.bookings.gateCountsOf(ids);
    const recentRows = await this.bookings.latestCheckInsOf(ids, GATE_RECENT_CHECK_INS);
    const seats = await this.bookings.seatsOf(recentRows.map((row) => row.id));
    const staff = await this.staffRefs.refsOf(recentRows.map((row) => row.checked_in_by_staff_id));

    const countsById = new Map(counts.map((row) => [row.showtime_id, row]));
    const showtimes: GateShowtime[] = views.map((view) => {
      const header = headers.get(view.id);
      if (!header) throw new AppError('INTERNAL', 'A listed showtime has no header.');
      const count = countsById.get(view.id);
      return {
        showtime: header,
        startTime: cairoWallClockOf(view.startsAt),
        scanOpensAt: subtractFromInstant(view.startsAt, {
          minutes: SCAN_OPENS_MINUTES_BEFORE_START,
        }),
        seatsSold: Number(count?.seats_sold ?? 0),
        seatsAdmitted: Number(count?.seats_admitted ?? 0),
      };
    });

    const labels = labelsByBooking(seats);
    const recent: GateCheckIn[] = recentRows.map((row) => ({
      reference: row.reference,
      checkedInAt: row.checked_in_at,
      seats: labels.get(row.id) ?? [],
      seatCount: row.seat_count,
      contactName: row.contact_name,
      showtimeId: row.showtime_id,
      scannedBy:
        row.checked_in_by_staff_id === null
          ? null
          : (staff.get(row.checked_in_by_staff_id) ?? null),
    }));

    return { theater: { id: theater.id, name: theater.name }, cinemaDate, showtimes, recent };
  }
}

/** Each booking's seat labels, in the order read. */
function labelsByBooking(seats: readonly BookingSeatRow[]): ReadonlyMap<number, string[]> {
  const labels = new Map<number, string[]>();
  for (const seat of seats) {
    const list = labels.get(seat.booking_id) ?? [];
    list.push(seat.seat_label);
    labels.set(seat.booking_id, list);
  }
  return labels;
}

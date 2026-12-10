import { Injectable, type OnModuleInit } from '@nestjs/common';
import { RegisteredShowtimeSales, ShowtimeSalesService } from '../showtimes/showtime-sales.service';
import type { ShowtimeSales } from '../showtimes/types';
import { BookingsRepository } from './bookings.repository';

/**
 * What each showtime sold (U7's seam, PRD A5): the seats, the number and the total of its
 * Confirmed and Completed bookings (stored `confirmed`), in one grouped query. Registered with
 * `RegisteredShowtimeSales` at boot, since showtimes cannot import bookings.
 */
@Injectable()
export class BookingShowtimeSales extends ShowtimeSalesService implements OnModuleInit {
  constructor(
    private readonly bookings: BookingsRepository,
    private readonly registry: RegisteredShowtimeSales,
  ) {
    super();
  }

  onModuleInit(): void {
    this.registry.register(this);
  }

  async salesOf(showtimeIds: readonly number[]): Promise<ReadonlyMap<number, ShowtimeSales>> {
    const rows = await this.bookings.salesOfShowtimes(showtimeIds);
    return new Map(
      rows.map((row) => [
        row.showtime_id,
        {
          seatsSold: Number(row.seats_sold),
          bookingCount: Number(row.booking_count),
          revenueAmount: Number(row.revenue),
        },
      ]),
    );
  }
}

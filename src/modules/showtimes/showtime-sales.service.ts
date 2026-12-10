import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error';
import type { ShowtimeSales } from './types';

/**
 * The seam through which the admin showtime reads learn what each showtime sold (PRD A5: the
 * sold bar of the timeline and list, the manage panel's seats, revenue and bookings): the
 * Confirmed and Completed bookings (stored `confirmed`) of each showtime, in one batched query.
 * A showtime with none is absent from the map.
 *
 * `ShowtimesModule` binds the token to `RegisteredShowtimeSales`: bookings imports showtimes, so
 * showtimes cannot import bookings, and bookings registers its source there at boot instead (the
 * registry pattern of `RegisteredTicketHolders`).
 */
export abstract class ShowtimeSalesService {
  abstract salesOf(showtimeIds: readonly number[]): Promise<ReadonlyMap<number, ShowtimeSales>>;
}

/**
 * The binding of `ShowtimeSalesService`: it asks the source bookings registered at boot, and
 * nothing is sold before one registers. A second registration is a wiring bug and fails the
 * start.
 */
@Injectable()
export class RegisteredShowtimeSales extends ShowtimeSalesService {
  private source: ShowtimeSalesService | undefined;

  register(source: ShowtimeSalesService): void {
    if (this.source) throw new AppError('INTERNAL', 'A showtime sales source is registered twice.');
    this.source = source;
  }

  salesOf(showtimeIds: readonly number[]): Promise<ReadonlyMap<number, ShowtimeSales>> {
    return this.source ? this.source.salesOf(showtimeIds) : Promise.resolve(new Map());
  }
}

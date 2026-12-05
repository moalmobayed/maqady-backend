import { MAX_SEATS_PER_HOLD } from '../bookings/bookings.constants';
import {
  SEED_CARD_TERMINAL_EVERY,
  SEED_LIST_LIMIT,
  SEED_SALES_PERCENT,
  SEED_SALES_SHOWTIMES_PER_THEATER,
} from './seed.constants';
import type {
  SeedApi,
  SeedContext,
  SeedCounterHold,
  SeedHallLayout,
  SeedPage,
  SeedSalesShowtime,
  SeedSeatSnapshot,
  SeedStepResult,
} from './types';

/**
 * The `sales` step: box office sales (walk-in, cash or card terminal) on today's showtimes,
 * through the same admin routes the box office uses, so the Overview has revenue, tickets and
 * occupancy to show. In each theater it picks up to `SEED_SALES_SHOWTIMES_PER_THEATER` of today's
 * showtimes that have not started, spread over the day (`spreadPick`), and sells each to a share
 * picked from its id (`seedSalesPercent`), front rows first. A showtime with a taken seat counts
 * as already sold and is left as it is, so the step can run again; run each day (the staging
 * schedule), it builds the revenue history one cinema day at a time. One staff member has one
 * counter hold at a time, so the sales go one after another. `created` counts the showtimes sold,
 * `kept` those already sold.
 */
export async function seedSales(context: SeedContext): Promise<SeedStepResult> {
  const { api } = context;
  const layouts = new Map<number, string[]>();
  let created = 0;
  let kept = 0;
  for (const theaterId of new Set(context.theaterIds.values())) {
    const page = await api.get<SeedPage<SeedSalesShowtime>>(
      `/admin/showtimes?theaterId=${theaterId}&date=${context.today}&status=scheduled&limit=${SEED_LIST_LIMIT}`,
    );
    const open = page.items.filter((showtime) => !showtime.hasStarted);
    for (const showtime of spreadPick(open, SEED_SALES_SHOWTIMES_PER_THEATER)) {
      let seats = layouts.get(showtime.hall.id);
      if (seats === undefined) {
        seats = seatLabelsOf(
          await api.get<SeedHallLayout>(`/admin/halls/${showtime.hall.id}/layout`),
        );
        layouts.set(showtime.hall.id, seats);
      }
      if (await sellShowtime(api, showtime, seats)) created += 1;
      else kept += 1;
    }
  }
  return { created, kept };
}

/** At most `count` of `items`, evenly spread from the first, in their order. */
export function spreadPick<T>(items: readonly T[], count: number): T[] {
  if (items.length <= count) return [...items];
  return Array.from(
    { length: count },
    (_, index) => items[Math.floor((index * items.length) / count)]!,
  );
}

/** How full the seed sells a showtime, in percent: within `SEED_SALES_PERCENT`, spread by its id. */
export function seedSalesPercent(showtimeId: number): number {
  const span = SEED_SALES_PERCENT.max - SEED_SALES_PERCENT.min + 1;
  return SEED_SALES_PERCENT.min + ((showtimeId * 37) % span);
}

/** The seats of a layout in row order, front first, leaving out every marked seat. */
export function seatLabelsOf(layout: SeedHallLayout): string[] {
  const marked = new Set(layout.seatMarks.map((mark) => `${mark.rowLabel}${mark.seatNumber}`));
  return layout.rows
    .flatMap((row) =>
      Array.from({ length: layout.seatsPerRow }, (_, index) => `${row.label}${index + 1}`),
    )
    .filter((label) => !marked.has(label));
}

/** Sells one showtime to its share, unless a seat of it is already taken. True when it sold. */
async function sellShowtime(
  api: SeedApi,
  showtime: SeedSalesShowtime,
  seats: readonly string[],
): Promise<boolean> {
  const snapshot = await api.get<SeedSeatSnapshot>(`/showtimes/${showtime.id}/seats`);
  if (snapshot.seats.length > 0) return false;
  const count = Math.ceil((showtime.seatCapacity * seedSalesPercent(showtime.id)) / 100);
  const toSell = seats.slice(0, count);
  for (let start = 0, sale = 0; start < toSell.length; start += MAX_SEATS_PER_HOLD, sale += 1) {
    const hold = await api.write<SeedCounterHold>('POST', '/admin/counter-holds', {
      showtimeId: showtime.id,
      seats: toSell.slice(start, start + MAX_SEATS_PER_HOLD),
    });
    const onTerminal = (showtime.id + sale) % SEED_CARD_TERMINAL_EVERY === 0;
    await api.write('POST', `/admin/bookings/${hold.reference}/counter-payments`, {
      method: onTerminal ? 'card_terminal' : 'cash',
      ...(onTerminal ? { receiptReference: `SEED-${showtime.id}-${sale + 1}` } : {}),
      customer: { kind: 'walk_in' },
    });
  }
  return true;
}

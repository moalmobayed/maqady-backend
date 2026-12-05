import { cairoWallClockOf } from '../../common/time/time';
import type { CalendarDate } from '../../common/time/types';
import { ALERT_KINDS } from './enums';
import { ratioOf } from './overview';
import type {
  Alert,
  AlertReadRow,
  HallGapRow,
  LowSalesRow,
  LowSalesShowtime,
  StaffAlert,
} from './types';

/**
 * The bell's alerts (U17; design §13.3 "Alerts"; PRD A1 "Needs attention"), as pure functions:
 * each condition becomes one alert with a stable key, so reading the bell twice, or two staff
 * members reading it, name the same alert the same way, and a key read once stays read. Low sales
 * and hall gaps are grouped by theater, so the panel stays short however many shows or halls are
 * involved.
 *
 * - `failed-payments:<cinemaDate>:<count>`: the count is in the key, so another failed payment
 *   makes a new key, unread again.
 * - `low-sales:theater-<theaterId>:<cinemaDate>`: one per theater with a showtime later today
 *   under the threshold.
 * - `hall-gap:theater-<theaterId>:<cinemaDate>`: one per theater with a hall gap in the window,
 *   keyed by its first gap day, so once that day passes or is filled the next one is new.
 */

export function failedPaymentsKey(cinemaDate: CalendarDate, count: number): string {
  return `failed-payments:${cinemaDate}:${count}`;
}

export function lowSalesKey(theaterId: number, cinemaDate: CalendarDate): string {
  return `low-sales:theater-${theaterId}:${cinemaDate}`;
}

export function hallGapKey(theaterId: number, cinemaDate: CalendarDate): string {
  return `hall-gap:theater-${theaterId}:${cinemaDate}`;
}

/**
 * Whether an alert belongs in one theater's view: a low-sales or hall-gap alert of that theater,
 * or the failed-payments alert, which is the chain's and shows in every scope.
 */
export function inTheater(alert: Alert, theaterId: number): boolean {
  const theater = alert.lowSales?.theater ?? alert.hallGap?.theater;
  return theater === undefined || theater.id === theaterId;
}

/** The `failed-payments` alert of today, or none when nothing failed. */
export function failedPaymentsAlert(cinemaDate: CalendarDate, count: number): Alert | null {
  if (count === 0) return null;
  return {
    key: failedPaymentsKey(cinemaDate, count),
    kind: 'failed_payments',
    cinemaDate,
    title: count === 1 ? '1 online payment failed today' : `${count} online payments failed today`,
    failedPayments: { count },
    lowSales: null,
    hallGap: null,
  };
}

/**
 * The `low-sales` alerts of today, one per theater, from rows soonest first: "Midnight Tram 23:30
 * in Hall 3, Maqady Zamalek, is 28% sold" for one showtime, "4 showtimes later today at Maqady
 * Zamalek are under 35% sold" for more.
 */
export function lowSalesAlerts(
  rows: readonly LowSalesRow[],
  cinemaDate: CalendarDate,
  thresholdPercent: number,
): Alert[] {
  return groupByTheater(rows).map((own) => {
    const first = own[0]!;
    const showtimes = own.map(lowSalesShowtimeOf);
    const soonest = showtimes[0]!;
    const theater = { id: first.theater_id, name: first.theater_name };
    const title =
      own.length === 1
        ? `${first.movie_title} ${cairoWallClockOf(first.starts_at)} in ${first.hall_name}, ${first.theater_name}, is ${Math.floor((first.tickets * 100) / first.seat_capacity)}% sold`
        : `${own.length} showtimes later today at ${first.theater_name} are under ${thresholdPercent}% sold`;
    return {
      key: lowSalesKey(first.theater_id, cinemaDate),
      kind: 'low_sales',
      cinemaDate,
      title,
      failedPayments: null,
      lowSales: { ...soonest, theater, showtimeCount: own.length, showtimes },
      hallGap: null,
    };
  });
}

/**
 * The `hall-gap` alerts, one per theater, from rows by date, theater and hall name: about the
 * theater's first gap day, "Hall 4 at Maqady Zamalek has no showtimes on 2026-10-17" or "3 halls at
 * Maqady Zamalek have no showtimes on 2026-10-17", with " (and 2 more days)" when later days of the
 * window have gaps too.
 */
export function hallGapAlerts(rows: readonly HallGapRow[]): Alert[] {
  return groupByTheater(rows).map((own) => {
    const first = own[0]!;
    const halls = own
      .filter((row) => row.cinema_date === first.cinema_date)
      .map((row) => ({ id: row.hall_id, name: row.hall_name }));
    const dates = [...new Set(own.map((row) => row.cinema_date))];
    const subject =
      halls.length === 1
        ? `${halls[0]!.name} at ${first.theater_name} has`
        : `${halls.length} halls at ${first.theater_name} have`;
    const more = dates.length - 1;
    const tail = more === 0 ? '' : ` (and ${more} more ${more === 1 ? 'day' : 'days'})`;
    return {
      key: hallGapKey(first.theater_id, first.cinema_date),
      kind: 'hall_gap',
      cinemaDate: first.cinema_date,
      title: `${subject} no showtimes on ${first.cinema_date}${tail}`,
      failedPayments: null,
      lowSales: null,
      hallGap: {
        hall: halls[0]!,
        theater: { id: first.theater_id, name: first.theater_name },
        hallCount: halls.length,
        halls,
        dates,
      },
    };
  });
}

/**
 * The panel's order: unread first; then failed payments, low sales (soonest show first), hall gaps
 * (soonest day first, then theater by name); the key breaks any tie, so the order is total.
 */
export function sortAlerts(alerts: readonly StaffAlert[]): StaffAlert[] {
  return [...alerts].sort((first, second) => {
    if (first.read !== second.read) return first.read ? 1 : -1;
    return compareAlerts(first, second);
  });
}

/** Each alert with whether this staff member has seen its key, and when first. */
export function withReadState(
  alerts: readonly Alert[],
  reads: readonly AlertReadRow[],
): StaffAlert[] {
  const seen = new Map(reads.map((row) => [row.alert_key, row.seen_at]));
  return alerts.map((alert) => {
    const readAt = seen.get(alert.key) ?? null;
    return { ...alert, read: readAt !== null, readAt };
  });
}

/**
 * Where the next page starts in `sorted`, after the alert with `key` (the cursor's sort key) at
 * 1-based `position` (its id): right after that key if it is still listed, else at the position,
 * so a page read while alerts change neither fails nor starts over.
 */
export function startAfter(sorted: readonly StaffAlert[], key: string, position: number): number {
  const index = sorted.findIndex((alert) => alert.key === key);
  return index === -1 ? Math.min(position, sorted.length) : index + 1;
}

function compareAlerts(first: Alert, second: Alert): number {
  const byKind = ALERT_KINDS.indexOf(first.kind) - ALERT_KINDS.indexOf(second.kind);
  if (byKind !== 0) return byKind;
  if (first.lowSales !== null && second.lowSales !== null) {
    const byStart = first.lowSales.startsAt.getTime() - second.lowSales.startsAt.getTime();
    if (byStart !== 0) return byStart;
  }
  if (first.hallGap !== null && second.hallGap !== null) {
    if (first.cinemaDate !== second.cinemaDate)
      return first.cinemaDate < second.cinemaDate ? -1 : 1;
    const byTheater = first.hallGap.theater.name.localeCompare(second.hallGap.theater.name, 'en');
    if (byTheater !== 0) return byTheater;
  }
  return first.key < second.key ? -1 : first.key > second.key ? 1 : 0;
}

function lowSalesShowtimeOf(row: LowSalesRow): LowSalesShowtime {
  return {
    showtimeId: row.showtime_id,
    startsAt: row.starts_at,
    movie: { id: row.movie_id, name: row.movie_title },
    hall: { id: row.hall_id, name: row.hall_name },
    ticketsSold: row.tickets,
    seatCapacity: row.seat_capacity,
    soldShare: ratioOf(row.tickets, row.seat_capacity) ?? 0,
  };
}

/** Rows grouped by theater, groups in the order of their first row, rows kept in order. */
function groupByTheater<Row extends { theater_id: number }>(rows: readonly Row[]): Row[][] {
  const groups = new Map<number, Row[]>();
  for (const row of rows) {
    const group = groups.get(row.theater_id);
    if (group) group.push(row);
    else groups.set(row.theater_id, [row]);
  }
  return [...groups.values()];
}

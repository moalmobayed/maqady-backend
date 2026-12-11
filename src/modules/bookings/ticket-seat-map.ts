import { seatLabel } from '../halls/hall-layout';
import type { TicketSeatCell, TicketSeatMap, TicketSeatMapLayout } from './types';

/**
 * The hall as the PDF ticket draws it: every row of the layout front to back, each seat number
 * a cell — `booked` for this booking's seats, `gap` for a `no_seat` cell, `seat` otherwise (a
 * wheelchair space is a seat). A booked label the layout does not have is left out.
 */
export function ticketSeatMap(
  layout: TicketSeatMapLayout,
  bookedLabels: readonly string[],
): TicketSeatMap {
  const booked = new Set(bookedLabels);
  const gaps = new Set(
    layout.seatMarks
      .filter((mark) => mark.kind === 'no_seat')
      .map((mark) => seatLabel(mark.rowLabel, mark.seatNumber)),
  );
  return {
    aisleAfter: [...layout.aisleAfter],
    rows: layout.rows.map((row) => ({
      label: row.label,
      cells: Array.from({ length: layout.seatsPerRow }, (_, index): TicketSeatCell => {
        const label = seatLabel(row.label, index + 1);
        if (gaps.has(label)) return 'gap';
        return booked.has(label) ? 'booked' : 'seat';
      }),
    })),
  };
}

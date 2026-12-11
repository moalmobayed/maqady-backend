import { ticketSeatMap } from '../../../../src/modules/bookings/ticket-seat-map';
import type { LayoutGrid } from '../../../../src/modules/halls/types';

const GRID: LayoutGrid = {
  seatsPerRow: 8,
  rows: [
    { index: 0, label: 'A', zone: 'front' },
    { index: 1, label: 'B', zone: 'middle' },
    { index: 2, label: 'C', zone: 'back' },
  ],
  seatMarks: [
    { rowLabel: 'A', seatNumber: 1, kind: 'no_seat' },
    { rowLabel: 'B', seatNumber: 4, kind: 'wheelchair' },
  ],
};

describe('ticketSeatMap', () => {
  it('lays out every row front to back with gaps, seats and the booked seats, and the aisles', () => {
    const map = ticketSeatMap({ ...GRID, aisleAfter: [4] }, ['B4', 'B5', 'C8']);

    expect(map.aisleAfter).toEqual([4]);
    expect(map.rows.map((row) => row.label)).toEqual(['A', 'B', 'C']);
    expect(map.rows.map((row) => row.cells.join(' '))).toEqual([
      'gap seat seat seat seat seat seat seat',
      'seat seat seat booked booked seat seat seat',
      'seat seat seat seat seat seat seat booked',
    ]);
  });

  it('ignores a booked label the layout no longer has, and never books a gap', () => {
    const map = ticketSeatMap({ ...GRID, aisleAfter: [4] }, ['A1', 'D3', 'A20']);
    expect(map.rows.flatMap((row) => row.cells).filter((cell) => cell === 'booked')).toEqual([]);
  });
});

import {
  seatLabelsOf,
  seedSalesPercent,
  spreadPick,
} from '../../../../src/modules/seed/seed-sales';
import { SEED_SALES_PERCENT } from '../../../../src/modules/seed/seed.constants';

describe('seed sales helpers', () => {
  it('picks at most the count, evenly spread from the first, in order', () => {
    const items = Array.from({ length: 10 }, (_, index) => index);
    expect(spreadPick(items, 4)).toEqual([0, 2, 5, 7]);
    expect(spreadPick(items, 10)).toEqual(items);
    expect(spreadPick([1, 2], 8)).toEqual([1, 2]);
    expect(spreadPick([], 8)).toEqual([]);
  });

  it('sells every showtime within the configured shares, above the 35% low-sales line', () => {
    const shares = Array.from({ length: 500 }, (_, index) => seedSalesPercent(index + 1));
    expect(Math.min(...shares)).toBe(SEED_SALES_PERCENT.min);
    expect(Math.max(...shares)).toBe(SEED_SALES_PERCENT.max);
    expect(SEED_SALES_PERCENT.min).toBeGreaterThan(35);
    expect(seedSalesPercent(81)).toBe(seedSalesPercent(81));
  });

  it('names the seats row by row, front first, without the marked ones', () => {
    expect(
      seatLabelsOf({
        seatsPerRow: 3,
        rows: [{ label: 'A' }, { label: 'B' }],
        seatMarks: [{ rowLabel: 'A', seatNumber: 2 }],
      }),
    ).toEqual(['A1', 'A3', 'B1', 'B2', 'B3']);
  });
});

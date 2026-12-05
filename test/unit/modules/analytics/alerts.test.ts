import {
  failedPaymentsAlert,
  failedPaymentsKey,
  hallGapAlerts,
  hallGapKey,
  inTheater,
  lowSalesAlerts,
  lowSalesKey,
  sortAlerts,
  startAfter,
  withReadState,
} from '../../../../src/modules/analytics/alerts';
import { ALERT_KEY_PATTERN } from '../../../../src/modules/analytics/analytics.constants';
import type { HallGapRow, LowSalesRow, StaffAlert } from '../../../../src/modules/analytics/types';

function lowSalesRow(overrides: Partial<LowSalesRow> = {}): LowSalesRow {
  return {
    showtime_id: 81,
    starts_at: new Date('2026-10-10T23:30:00+03:00'),
    seat_capacity: 192,
    theater_id: 3,
    theater_name: 'Maqady Zamalek',
    hall_id: 30,
    hall_name: 'Hall 3',
    movie_id: 300,
    movie_title: 'Midnight Tram',
    tickets: 54,
    ...overrides,
  };
}

function gapRow(overrides: Partial<HallGapRow> = {}): HallGapRow {
  return {
    hall_id: 40,
    hall_name: 'Hall 4',
    theater_id: 3,
    theater_name: 'Maqady Zamalek',
    cinema_date: '2026-10-17',
    ...overrides,
  };
}

const lowSalesAlert = (row: LowSalesRow, cinemaDate: string) =>
  lowSalesAlerts([row], cinemaDate, 35)[0]!;
const hallGapAlert = (row: HallGapRow) => hallGapAlerts([row])[0]!;

const unread = (alert: ReturnType<typeof hallGapAlert>): StaffAlert => ({
  ...alert,
  read: false,
  readAt: null,
});

describe('alerts', () => {
  it('builds stable keys in the key alphabet', () => {
    expect(failedPaymentsKey('2026-10-10', 6)).toBe('failed-payments:2026-10-10:6');
    expect(lowSalesKey(3, '2026-10-10')).toBe('low-sales:theater-3:2026-10-10');
    expect(hallGapKey(3, '2026-10-17')).toBe('hall-gap:theater-3:2026-10-17');
    for (const key of [
      failedPaymentsKey('2026-10-10', 6),
      lowSalesKey(3, '2026-10-10'),
      hallGapKey(3, '2026-10-17'),
    ]) {
      expect(ALERT_KEY_PATTERN.test(key)).toBe(true);
    }
  });

  it('raises failed payments only when some failed, with the count in its key and title', () => {
    expect(failedPaymentsAlert('2026-10-10', 0)).toBeNull();
    expect(failedPaymentsAlert('2026-10-10', 1)).toMatchObject({
      key: 'failed-payments:2026-10-10:1',
      title: '1 online payment failed today',
      failedPayments: { count: 1 },
    });
    expect(failedPaymentsAlert('2026-10-10', 6)).toEqual({
      key: 'failed-payments:2026-10-10:6',
      kind: 'failed_payments',
      cinemaDate: '2026-10-10',
      title: '6 online payments failed today',
      failedPayments: { count: 6 },
      lowSales: null,
      hallGap: null,
    });
  });

  it('describes a low-sales showtime with its Cairo start time and a percentage rounded down', () => {
    const showtime = {
      showtimeId: 81,
      startsAt: new Date('2026-10-10T23:30:00+03:00'),
      movie: { id: 300, name: 'Midnight Tram' },
      hall: { id: 30, name: 'Hall 3' },
      ticketsSold: 54,
      seatCapacity: 192,
      soldShare: 0.2813,
    };
    expect(lowSalesAlert(lowSalesRow(), '2026-10-10')).toEqual({
      key: 'low-sales:theater-3:2026-10-10',
      kind: 'low_sales',
      cinemaDate: '2026-10-10',
      title: 'Midnight Tram 23:30 in Hall 3, Maqady Zamalek, is 28% sold',
      failedPayments: null,
      lowSales: {
        ...showtime,
        theater: { id: 3, name: 'Maqady Zamalek' },
        showtimeCount: 1,
        showtimes: [showtime],
      },
      hallGap: null,
    });
    // 69 of 199 is 34.67%: rounded it would read 35%, so it is rounded down, under the threshold.
    expect(
      lowSalesAlert(lowSalesRow({ tickets: 69, seat_capacity: 199 }), '2026-10-10').title,
    ).toMatch(/is 34% sold$/);
  });

  it('groups low-sales showtimes into one alert per theater, the soonest first', () => {
    const alerts = lowSalesAlerts(
      [
        lowSalesRow({ showtime_id: 80, starts_at: new Date('2026-10-10T19:00:00+03:00') }),
        lowSalesRow({ showtime_id: 90, theater_id: 4, theater_name: 'Maqady Maadi' }),
        lowSalesRow({ showtime_id: 81 }),
      ],
      '2026-10-10',
      35,
    );
    expect(alerts.map((alert) => [alert.key, alert.title])).toEqual([
      [
        'low-sales:theater-3:2026-10-10',
        '2 showtimes later today at Maqady Zamalek are under 35% sold',
      ],
      [
        'low-sales:theater-4:2026-10-10',
        'Midnight Tram 23:30 in Hall 3, Maqady Maadi, is 28% sold',
      ],
    ]);
    expect(alerts[0]!.lowSales).toMatchObject({ showtimeId: 80, showtimeCount: 2 });
    expect(alerts[0]!.lowSales!.showtimes.map((showtime) => showtime.showtimeId)).toEqual([80, 81]);
  });

  it('describes a hall gap on its own cinema date', () => {
    expect(hallGapAlert(gapRow())).toEqual({
      key: 'hall-gap:theater-3:2026-10-17',
      kind: 'hall_gap',
      cinemaDate: '2026-10-17',
      title: 'Hall 4 at Maqady Zamalek has no showtimes on 2026-10-17',
      failedPayments: null,
      lowSales: null,
      hallGap: {
        hall: { id: 40, name: 'Hall 4' },
        theater: { id: 3, name: 'Maqady Zamalek' },
        hallCount: 1,
        halls: [{ id: 40, name: 'Hall 4' }],
        dates: ['2026-10-17'],
      },
    });
  });

  it('groups hall gaps into one alert per theater, about its first gap day', () => {
    const alerts = hallGapAlerts([
      gapRow({ hall_id: 41, hall_name: 'Hall 1', cinema_date: '2026-10-11' }),
      gapRow({ hall_id: 42, hall_name: 'Hall 2', cinema_date: '2026-10-11' }),
      gapRow({
        hall_id: 50,
        theater_id: 5,
        theater_name: 'Maqady Maadi',
        cinema_date: '2026-10-11',
      }),
      gapRow({ hall_id: 41, hall_name: 'Hall 1', cinema_date: '2026-10-12' }),
      gapRow({ hall_id: 41, hall_name: 'Hall 1', cinema_date: '2026-10-14' }),
    ]);
    expect(alerts.map((alert) => [alert.key, alert.title])).toEqual([
      [
        'hall-gap:theater-3:2026-10-11',
        '2 halls at Maqady Zamalek have no showtimes on 2026-10-11 (and 2 more days)',
      ],
      ['hall-gap:theater-5:2026-10-11', 'Hall 4 at Maqady Maadi has no showtimes on 2026-10-11'],
    ]);
    expect(alerts[0]!.hallGap).toMatchObject({
      hall: { id: 41, name: 'Hall 1' },
      hallCount: 2,
      dates: ['2026-10-11', '2026-10-12', '2026-10-14'],
    });
    expect(hallGapAlerts([gapRow(), gapRow({ cinema_date: '2026-10-18' })])[0]!.title).toBe(
      'Hall 4 at Maqady Zamalek has no showtimes on 2026-10-17 (and 1 more day)',
    );
  });

  it('marks the keys this member has seen, with when', () => {
    const seenAt = new Date('2026-10-10T09:00:00+03:00');
    const states = withReadState(
      [hallGapAlert(gapRow()), hallGapAlert(gapRow({ theater_id: 4 }))],
      [
        { alert_key: 'hall-gap:theater-4:2026-10-17', seen_at: seenAt },
        { alert_key: 'hall-gap:theater-9:2026-10-17', seen_at: seenAt },
      ],
    );
    expect(states.map((state) => [state.key, state.read, state.readAt])).toEqual([
      ['hall-gap:theater-3:2026-10-17', false, null],
      ['hall-gap:theater-4:2026-10-17', true, seenAt],
    ]);
  });

  it('sorts unread first, then by kind, start time, day and theater', () => {
    const failed = unread(failedPaymentsAlert('2026-10-10', 2)!);
    const late = unread(lowSalesAlert(lowSalesRow(), '2026-10-10'));
    const early = unread(
      lowSalesAlert(
        lowSalesRow({ theater_id: 4, starts_at: new Date('2026-10-10T19:00:00+03:00') }),
        '2026-10-10',
      ),
    );
    const gapLater = unread(hallGapAlert(gapRow({ cinema_date: '2026-10-12' })));
    const gapB = unread(hallGapAlert(gapRow({ theater_id: 5, theater_name: 'Maqady Maadi' })));
    const gapA = unread(hallGapAlert(gapRow({ cinema_date: '2026-10-11' })));
    const readFailed = { ...failed, read: true };
    expect(
      sortAlerts([gapB, readFailed, gapLater, late, gapA, early]).map((alert) => alert.key),
    ).toEqual([
      'low-sales:theater-4:2026-10-10',
      'low-sales:theater-3:2026-10-10',
      'hall-gap:theater-3:2026-10-11',
      'hall-gap:theater-3:2026-10-12',
      'hall-gap:theater-5:2026-10-17',
      'failed-payments:2026-10-10:2',
    ]);
  });

  it('continues a page after its last key, or at its position once that key is gone', () => {
    const list = ['11', '12', '14', '15'].map((day) =>
      unread(hallGapAlert(gapRow({ cinema_date: `2026-10-${day}` }))),
    );
    expect(startAfter(list, 'hall-gap:theater-3:2026-10-12', 2)).toBe(2);
    expect(startAfter(list, 'hall-gap:theater-3:2026-10-13', 2)).toBe(2);
    expect(startAfter(list, 'hall-gap:theater-3:2026-10-13', 9)).toBe(4);
  });

  it("keeps one theater's low-sales and hall-gap alerts, and the chain's failed payments", () => {
    const failed = failedPaymentsAlert('2026-10-10', 6)!;
    expect(inTheater(failed, 4)).toBe(true);
    expect(inTheater(lowSalesAlert(lowSalesRow(), '2026-10-10'), 3)).toBe(true);
    expect(inTheater(lowSalesAlert(lowSalesRow(), '2026-10-10'), 4)).toBe(false);
    expect(inTheater(hallGapAlert(gapRow()), 3)).toBe(true);
    expect(inTheater(hallGapAlert(gapRow({ theater_id: 5 })), 3)).toBe(false);
  });
});

import type { Response } from 'supertest';
import { EmailSender } from '../../../../src/modules/messaging/senders/email-sender';
import { listAdminBookings, paidOnline } from '../../../support/admin-bookings';
import { counterSale } from '../../../support/box-office';
import { customerHold } from '../../../support/checkout';
import { TestClock } from '../../../support/clock';
import { bookableShowtime } from '../../../support/holds';
import { RecordingEmailSender } from '../../../support/messaging/recording-email-sender';
import { staffSession } from '../../../support/staff-auth';
import { createTestApp } from '../../../support/test-app';
import type { BookableShowtimeFixture, StaffSession, TestApp } from '../../../support/types';

jest.setTimeout(180_000);

/** Saturday 10 October 2026, 10:00 Cairo time: cinema day 2026-10-10; the shows are on the 11th. */
const NOW = new Date('2026-10-10T10:00:00+03:00');

interface StoredBooking {
  id: number;
  reference: string;
  total_amount: number;
  created_at: Date;
}

function expectError(response: Response, status: number, code: string): void {
  expect({ status: response.status, code: response.body?.error?.code }).toEqual({ status, code });
}

const references = (response: Response): string[] =>
  (response.body.items as { reference: string }[]).map((item) => item.reference);

/** Rows in `key` order, then id, both in `order` (the server's tie-break). */
function sortedBy(
  rows: readonly StoredBooking[],
  key: (row: StoredBooking) => number | string,
  order: 'asc' | 'desc',
): string[] {
  const sign = order === 'asc' ? 1 : -1;
  return [...rows]
    .sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      if (ka !== kb) return (ka < kb ? -1 : 1) * sign;
      return (a.id - b.id) * sign;
    })
    .map((row) => row.reference);
}

/**
 * Page paging of `GET /admin/bookings` (ADR 0005): `page`, `pageSize`, `sort` and `order`, beside
 * the unchanged cursor mode. Real app and Postgres; only Resend is replaced.
 */
describe('Admin bookings, page mode (integration)', () => {
  let testApp: TestApp;
  let admin: StaffSession;
  let boxOffice: StaffSession;
  let showtimeA: BookableShowtimeFixture;
  let showtimeB: BookableShowtimeFixture;
  let stored: StoredBooking[];
  const clock = new TestClock(NOW);

  beforeAll(async () => {
    testApp = await createTestApp({
      clock,
      overrides: [{ provide: EmailSender, useValue: new RecordingEmailSender() }],
    });
    admin = await staffSession(testApp, 'admin');
    boxOffice = await staffSession(testApp, 'box_office');
    showtimeA = await bookableShowtime(testApp, admin);
    showtimeB = await bookableShowtime(testApp, admin);
    await testApp.knex.raw(
      'TRUNCATE booking_notes, payments, seat_claims, booking_seats, bookings, hold_refusals, audit_events, idempotency_keys, messages CASCADE',
    );

    // Two holds made at the same instant (a createdAt tie), then three sales a minute apart.
    await customerHold(testApp, showtimeA.showtimeId, ['C1']);
    await customerHold(testApp, showtimeB.showtimeId, ['C1', 'C2', 'C3']);
    clock.advance({ minutes: 1 });
    await paidOnline(testApp, showtimeA.showtimeId, ['B2', 'B3']);
    clock.advance({ minutes: 1 });
    await counterSale(testApp, boxOffice.authorization, showtimeB.showtimeId, ['A2']);
    clock.advance({ minutes: 1 });
    await counterSale(testApp, boxOffice.authorization, showtimeA.showtimeId, ['D1', 'D2', 'D3']);

    stored = await testApp
      .knex('bookings')
      .select<StoredBooking[]>('id', 'reference', 'total_amount', 'created_at')
      .orderBy('id');
    expect(stored).toHaveLength(5);
  });

  afterAll(async () => {
    await testApp.close();
  });

  const list = (query: Record<string, string | number>) =>
    listAdminBookings(testApp, boxOffice.authorization, query);

  it('answers page 1 and page 2 with page, pageSize, total and totalPages', async () => {
    const newestFirst = sortedBy(stored, (row) => row.created_at.getTime(), 'desc');

    const first = await list({ page: 1, pageSize: 2 });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ page: 1, pageSize: 2, total: 5, totalPages: 3 });
    expect(first.body.nextCursor).toBeNull();
    expect(references(first)).toEqual(newestFirst.slice(0, 2));

    const second = await list({ page: 2, pageSize: 2 });
    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    expect(references(second)).toEqual(newestFirst.slice(2, 4));

    const last = await list({ page: 3, pageSize: 2 });
    expect(references(last)).toEqual(newestFirst.slice(4));
  });

  it('defaults to pageSize 25, sorted by createdAt, newest first', async () => {
    const response = await list({ page: 1 });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 1, pageSize: 25, total: 5, totalPages: 1 });
    expect(references(response)).toEqual(
      sortedBy(stored, (row) => row.created_at.getTime(), 'desc'),
    );
  });

  it('sorts ascending and descending, breaking ties by id in the same direction', async () => {
    for (const order of ['asc', 'desc'] as const) {
      const byCreated = await list({ page: 1, pageSize: 10, sort: 'createdAt', order });
      expect(references(byCreated)).toEqual(
        sortedBy(stored, (row) => row.created_at.getTime(), order),
      );
      const byTotal = await list({ page: 1, pageSize: 10, sort: 'total', order });
      expect(references(byTotal)).toEqual(sortedBy(stored, (row) => row.total_amount, order));
      const byReference = await list({ page: 1, pageSize: 10, sort: 'reference', order });
      expect(references(byReference)).toEqual(sortedBy(stored, (row) => row.reference, order));
    }
  });

  it('sorts by the showtime start and by the status shown', async () => {
    const byStart = await list({ page: 1, pageSize: 10, sort: 'startsAt', order: 'asc' });
    expect(byStart.status).toBe(200);
    const starts = (byStart.body.items as { showtime: { startsAt: string } }[]).map((item) =>
      Date.parse(item.showtime.startsAt),
    );
    expect(starts).toEqual([...starts].sort((a, b) => a - b));

    const byStatus = await list({ page: 1, pageSize: 10, sort: 'status', order: 'desc' });
    expect(byStatus.status).toBe(200);
    const statuses = (byStatus.body.items as { status: string }[]).map((item) => item.status);
    expect(statuses).toEqual([...statuses].sort().reverse());
  });

  it('applies the filters to the items and to total', async () => {
    const response = await list({ page: 1, pageSize: 1, channel: 'counter' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 1, pageSize: 1, total: 2, totalPages: 2 });
    expect(response.body.items).toHaveLength(1);
  });

  it('answers a page past the end with no items and the real total', async () => {
    const response = await list({ page: 9, pageSize: 2 });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      items: [],
      page: 9,
      pageSize: 2,
      total: 5,
      totalPages: 3,
    });
  });

  it('answers totalPages 0 when nothing matches', async () => {
    const response = await list({ page: 1, q: 'MQ-ZZZZZZ' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ items: [], total: 0, totalPages: 0 });
  });

  it('refuses page with cursor or limit, and sort, order or pageSize without page', async () => {
    const cursor = (await list({ limit: 1 })).body.nextCursor as string;
    expect(cursor).toEqual(expect.any(String));
    const refused: Record<string, string | number>[] = [
      { page: 1, cursor },
      { page: 1, limit: 5 },
      { sort: 'total' },
      { order: 'asc' },
      { pageSize: 10 },
      { cursor, sort: 'createdAt' },
    ];
    for (const query of refused) {
      expectError(await list(query), 400, 'VALIDATION_FAILED');
    }
  });

  it('refuses a bad page, pageSize, sort or order', async () => {
    const bad: Record<string, string | number>[] = [
      { page: 0 },
      { page: 'x' },
      { page: 1, pageSize: 0 },
      { page: 1, pageSize: 101 },
      { page: 1, sort: 'contactName' },
      { page: 1, order: 'up' },
    ];
    for (const query of bad) {
      expectError(await list(query), 400, 'VALIDATION_FAILED');
    }
  });

  it('keeps cursor mode unchanged: no page fields, nextCursor walks the list', async () => {
    const first = await list({ limit: 2 });
    expect(first.status).toBe(200);
    expect(Object.keys(first.body).sort()).toEqual(['items', 'nextCursor', 'total']);
    const second = await list({ limit: 2, cursor: first.body.nextCursor as string });
    expect([...references(first), ...references(second)]).toEqual(
      sortedBy(stored, (row) => row.created_at.getTime(), 'desc').slice(0, 4),
    );
  });
});

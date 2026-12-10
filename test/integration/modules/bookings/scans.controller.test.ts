import { randomUUID } from 'node:crypto';
import type { Response } from 'supertest';
import { QrCodeService } from '../../../../src/modules/bookings/qr-code.service';
import { counterHold, counterSale, scanTicket } from '../../../support/box-office';
import { customerHold, pay } from '../../../support/checkout';
import { TestClock } from '../../../support/clock';
import { bookableShowtime } from '../../../support/holds';
import { SHOWTIMES } from '../../../support/showtimes';
import { signInStaff, staffSession } from '../../../support/staff-auth';
import { createTestApp } from '../../../support/test-app';
import type { BookableShowtimeFixture, StaffSession, TestApp } from '../../../support/types';

jest.setTimeout(180_000);

/** Sales happen the day before; scans on the evening of the 19:30 showtime (ends 21:30). */
const SALE_TIME = new Date('2026-10-10T10:00:00+03:00');
const STARTS_AT = new Date('2026-10-11T19:30:00+03:00');
const OPENS_AT = new Date('2026-10-11T18:30:00+03:00');
const AT_DOOR = new Date('2026-10-11T19:12:40+03:00');

function expectError(response: Response, status: number, code: string): void {
  expect({ status: response.status, code: response.body?.error?.code }).toEqual({ status, code });
}

/**
 * Ticket scanning at the entrance (design §7.9; PRD "Scan tickets", "Tickets and QR codes"):
 * the QR signature and version, the theater, the showtime's status and window, one check-in per
 * booking, and typed references that admit only on a confirmed second request. Real app and
 * Postgres, nothing replaced; refunds and edits (U14) are reproduced on the row they change.
 */
describe('Ticket scanning (integration)', () => {
  let testApp: TestApp;
  let admin: StaffSession;
  let seller: StaffSession;
  let scanner: StaffSession;
  let showtime: BookableShowtimeFixture;
  let elsewhere: BookableShowtimeFixture;
  let late: BookableShowtimeFixture;
  let early: BookableShowtimeFixture;
  let endsAt: Date;
  const clock = new TestClock(SALE_TIME);

  /** Moves the clock and signs the scanner in again, since access tokens are short-lived. */
  const at = async (instant: Date): Promise<StaffSession> => {
    clock.set(instant);
    scanner = await signInStaff(testApp, scanner.email, scanner.password);
    return scanner;
  };
  const scan = (body: Record<string, unknown>) => scanTicket(testApp, scanner.authorization, body);
  const sold = async (seats: string[], theater = showtime) => {
    clock.set(SALE_TIME);
    const fresh = await signInStaff(testApp, seller.email, seller.password);
    const sale = await counterSale(testApp, fresh.authorization, theater.showtimeId, seats, {
      method: 'cash',
      customer: { kind: 'contact', fullName: 'Karim Mostafa' },
    });
    return {
      reference: sale.body.booking.reference as string,
      code: sale.body.booking.ticket.qrCode as string,
    };
  };
  const checkIn = (reference: string) =>
    testApp
      .knex('bookings')
      .select('checked_in_at', 'checked_in_by_staff_id')
      .where({ reference })
      .first();

  beforeAll(async () => {
    testApp = await createTestApp({ clock });
    admin = await staffSession(testApp, 'admin');
    seller = await staffSession(testApp, 'box_office');
    scanner = await staffSession(testApp, 'box_office');
    showtime = await bookableShowtime(testApp, admin);
    elsewhere = await bookableShowtime(testApp, admin);
    late = await bookableShowtime(testApp, admin, { fixture: showtime, startTime: '22:00' });
    early = await bookableShowtime(testApp, admin, { fixture: showtime, startTime: '13:00' });
    const row = (await testApp
      .knex('showtimes')
      .select('ends_at')
      .where({ id: showtime.showtimeId })
      .first()) as { ends_at: Date };
    endsAt = row.ends_at;
  });

  beforeEach(async () => {
    clock.set(SALE_TIME);
    await testApp.knex.raw(
      'TRUNCATE payments, seat_claims, booking_seats, bookings, hold_refusals, audit_events, idempotency_keys, messages CASCADE',
    );
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('checks a QR code in once; the second scan says already used, with the first time', async () => {
    const { reference, code } = await sold(['B2', 'B3']);
    await at(AT_DOOR);

    const first = await scan({ theaterId: showtime.theaterId, code });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      result: 'VALID',
      reason: null,
      admits: 2,
      checkedInAt: '2026-10-11T19:12:40+03:00',
      scannedAt: '2026-10-11T19:12:40+03:00',
      booking: {
        reference,
        status: 'confirmed',
        seats: ['B2', 'B3'],
        seatCount: 2,
        contactName: 'Karim Mostafa',
        showtime: { id: showtime.showtimeId, theater: { id: showtime.theaterId } },
      },
    });
    expect(await checkIn(reference)).toEqual({
      checked_in_at: AT_DOOR,
      checked_in_by_staff_id: scanner.staffUserId,
    });

    await at(new Date('2026-10-11T19:20:00+03:00'));
    const second = await scan({ theaterId: showtime.theaterId, code });
    expect(second.body).toMatchObject({
      result: 'ALREADY_USED',
      reason: null,
      admits: 2,
      checkedInAt: '2026-10-11T19:12:40+03:00',
      scannedAt: '2026-10-11T19:20:00+03:00',
    });
    expect(await checkIn(reference)).toEqual({
      checked_in_at: AT_DOOR,
      checked_in_by_staff_id: scanner.staffUserId,
    });
    const events = await testApp
      .knex('audit_events')
      .select('action', 'actor_kind', 'actor_staff_user_id', 'metadata')
      .where({ action: 'booking.checked_in' });
    expect(events).toEqual([
      {
        action: 'booking.checked_in',
        actor_kind: 'staff',
        actor_staff_user_id: scanner.staffUserId,
        metadata: { theaterId: showtime.theaterId, via: 'qr' },
      },
    ]);
  });

  it("scans a customer's online ticket the same way", async () => {
    clock.set(SALE_TIME);
    const online = await customerHold(testApp, showtime.showtimeId, ['C4']);
    const paid = await pay(testApp, online.customer.authorization, online.reference);
    await at(AT_DOOR);
    const response = await scan({
      theaterId: showtime.theaterId,
      code: paid.body.booking.ticket.qrCode as string,
    });
    expect(response.body).toMatchObject({ result: 'VALID', admits: 1 });
  });

  it('refuses a forged or tampered QR code, or any other text, as NOT_FOUND and writes nothing', async () => {
    const { reference, code } = await sold(['B4']);
    await at(AT_DOOR);
    const [prefix, ref, version, signature] = code.split('.') as [string, string, string, string];
    const forged = testApp.app.get(QrCodeService);
    const flipped = `${signature.slice(0, -1)}${signature.endsWith('A') ? 'B' : 'A'}`;
    for (const text of [
      `${prefix}.${ref}.${version}.${flipped}`,
      `${prefix}.${ref}.2.${signature}`,
      `${prefix}.MQ-222222.${version}.${signature}`,
      reference,
      'https://example.com/not-a-ticket',
      forged.payloadFor('MQ-222222', 1),
    ]) {
      const response = await scan({ theaterId: showtime.theaterId, code: text });
      expect({ text, status: response.status, body: response.body }).toEqual({
        text,
        status: 200,
        body: {
          result: 'NOT_FOUND',
          reason: null,
          admits: null,
          checkedInAt: null,
          scannedAt: '2026-10-11T19:12:40+03:00',
          booking: null,
        },
      });
    }
    expect(await checkIn(reference)).toEqual({ checked_in_at: null, checked_in_by_staff_id: null });
    expect(
      await testApp.knex('audit_events').count<{ n: number }[]>({ n: '*' }).where({
        action: 'booking.checked_in',
      }),
    ).toEqual([{ n: 0 }]);
  });

  it("refuses another theater's ticket and a cancelled showtime as WRONG_SHOWTIME", async () => {
    const there = await sold(['C1'], elsewhere);
    const cancelledSale = await sold(['C2'], late);
    const fresh = await signInStaff(testApp, admin.email, admin.password);
    const cancelled = await testApp
      .http()
      .patch(`${SHOWTIMES}/${late.showtimeId}`)
      .set('Authorization', fresh.authorization)
      .set('Idempotency-Key', randomUUID())
      .send({ status: 'cancelled', cancelReason: 'technical_issue' });
    expect(cancelled.status).toBe(200);

    await at(new Date('2026-10-11T21:30:00+03:00'));
    const wrong = await scan({ theaterId: showtime.theaterId, code: there.code });
    expect(wrong.body).toMatchObject({
      result: 'WRONG_SHOWTIME',
      reason: 'other_theater',
      admits: null,
      booking: { reference: there.reference, showtime: { theater: { id: elsewhere.theaterId } } },
    });
    const response = await scan({ theaterId: showtime.theaterId, code: cancelledSale.code });
    expect(response.body).toMatchObject({
      result: 'WRONG_SHOWTIME',
      reason: 'cancelled',
      booking: { reference: cancelledSale.reference },
    });
    for (const reference of [there.reference, cancelledSale.reference]) {
      expect((await checkIn(reference)).checked_in_at).toBeNull();
    }
  });

  it('opens 60 minutes before the start and closes when the showtime ends', async () => {
    const { reference, code } = await sold(['D1']);
    await at(new Date(OPENS_AT.getTime() - 1000));
    expect((await scan({ theaterId: showtime.theaterId, code })).body).toMatchObject({
      result: 'WRONG_SHOWTIME',
      reason: 'not_open_yet',
    });
    await at(endsAt);
    expect((await scan({ theaterId: showtime.theaterId, code })).body).toMatchObject({
      result: 'WRONG_SHOWTIME',
      reason: 'ended',
    });
    expect((await checkIn(reference)).checked_in_at).toBeNull();
    await at(OPENS_AT);
    expect((await scan({ theaterId: showtime.theaterId, code })).body).toMatchObject({
      result: 'VALID',
    });
    expect(STARTS_AT.getTime() - OPENS_AT.getTime()).toBe(60 * 60 * 1000);
  });

  it('refuses a refunded booking, and a QR code an edit replaced', async () => {
    const refunded = await sold(['A2']);
    const edited = await sold(['A3']);
    // U14 refunds and edits; reproduce the rows they leave behind.
    await testApp
      .knex('bookings')
      .where({ reference: refunded.reference })
      .update({ status: 'refunded', refunded_at: SALE_TIME });
    await testApp.knex('bookings').where({ reference: edited.reference }).update({ qr_version: 2 });
    await at(AT_DOOR);

    expect((await scan({ theaterId: showtime.theaterId, code: refunded.code })).body).toMatchObject(
      { result: 'NOT_VALID', reason: 'refunded', booking: { status: 'refunded' } },
    );
    expect((await scan({ theaterId: showtime.theaterId, code: edited.code })).body).toMatchObject({
      result: 'NOT_VALID',
      reason: 'replaced',
    });
    const current = testApp.app.get(QrCodeService).payloadFor(edited.reference, 2);
    expect((await scan({ theaterId: showtime.theaterId, code: current })).body).toMatchObject({
      result: 'VALID',
    });
    expect((await checkIn(refunded.reference)).checked_in_at).toBeNull();
  });

  describe('typed references', () => {
    it('shows the booking first and admits it only on the confirmed second request', async () => {
      const { reference } = await sold(['B6', 'B7']);
      await at(AT_DOOR);
      const typed = ` ${reference.toLowerCase()} `;

      const shown = await scan({ theaterId: showtime.theaterId, reference: typed });
      expect(shown.status).toBe(200);
      expect(shown.body).toMatchObject({
        result: 'CONFIRM_REQUIRED',
        reason: null,
        admits: 2,
        checkedInAt: null,
        booking: { reference, seats: ['B6', 'B7'], contactName: 'Karim Mostafa' },
      });
      const notYet = await scan({ theaterId: showtime.theaterId, reference, confirm: false });
      expect(notYet.body.result).toBe('CONFIRM_REQUIRED');
      expect((await checkIn(reference)).checked_in_at).toBeNull();

      const admitted = await scan({ theaterId: showtime.theaterId, reference, confirm: true });
      expect(admitted.body).toMatchObject({ result: 'VALID', admits: 2 });
      expect((await checkIn(reference)).checked_in_by_staff_id).toBe(scanner.staffUserId);
      const event = await testApp
        .knex('audit_events')
        .select('metadata')
        .where({ action: 'booking.checked_in' })
        .first();
      expect(event).toEqual({ metadata: { theaterId: showtime.theaterId, via: 'reference' } });

      const again = await scan({ theaterId: showtime.theaterId, reference, confirm: true });
      expect(again.body).toMatchObject({
        result: 'ALREADY_USED',
        checkedInAt: '2026-10-11T19:12:40+03:00',
      });
    });

    it('settles a due online payment before judging a typed reference, so a paid customer is admitted', async () => {
      clock.set(SALE_TIME);
      const online = await customerHold(testApp, showtime.showtimeId, ['C6']);
      const paying = await pay(testApp, online.customer.authorization, online.reference, {
        method: 'card',
        token: 'sim_card_slow',
      });
      expect(paying.body.payment.status).toBe('processing');
      await at(AT_DOOR);

      const admitted = await scan({
        theaterId: showtime.theaterId,
        reference: online.reference,
        confirm: true,
      });
      expect(admitted.body).toMatchObject({
        result: 'VALID',
        reason: null,
        admits: 1,
        booking: { reference: online.reference, status: 'confirmed' },
      });
      expect((await checkIn(online.reference)).checked_in_by_staff_id).toBe(scanner.staffUserId);
    });

    it('never admits a booking an edit moved to another showtime while the scan waited', async () => {
      const { reference } = await sold(['D4']);
      await at(AT_DOOR);
      const booking = (await testApp
        .knex('bookings')
        .select('id')
        .where({ reference })
        .first()) as { id: number };

      // Hold the showtime so the scan reads the booking, then waits for its FOR SHARE lock.
      const blocker = await testApp.knex.transaction();
      try {
        await blocker.raw('SELECT id FROM showtimes WHERE id = ? FOR UPDATE', [
          showtime.showtimeId,
        ]);
        const scanning = scan({ theaterId: showtime.theaterId, reference, confirm: true }).then(
          (response) => response,
        );
        for (let waited = 0; ; waited += 1) {
          const [{ n }] = (
            await testApp.knex.raw<{ rows: { n: number }[] }>(
              "SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
            )
          ).rows as [{ n: number }];
          if (n > 0) break;
          if (waited > 200) throw new Error('the scan never waited for the showtime lock');
          await new Promise((resolve) => setTimeout(resolve, 25));
        }
        // An edit (U14) moves the booking to a showtime of another theater, keeping its QR version.
        await testApp.knex.transaction(async (trx) => {
          await trx('seat_claims').where({ booking_id: booking.id }).delete();
          await trx('bookings')
            .where({ id: booking.id })
            .update({ showtime_id: elsewhere.showtimeId });
        });
        await blocker.commit();

        const response = await scanning;
        expect(response.body).toMatchObject({ result: 'WRONG_SHOWTIME', reason: 'other_theater' });
        expect(response.body.booking.showtime.id).toBe(elsewhere.showtimeId);
        expect((await checkIn(reference)).checked_in_at).toBeNull();
      } finally {
        if (!blocker.isCompleted()) await blocker.rollback();
      }
    });

    it('refuses a wrong reference, an unpaid hold and a reference of another theater', async () => {
      const there = await sold(['B1'], elsewhere);
      const fresh = await signInStaff(testApp, seller.email, seller.password);
      const hold = await counterHold(testApp, fresh.authorization, showtime.showtimeId, ['B8']);
      await at(AT_DOOR);

      const wrong = await scan({
        theaterId: showtime.theaterId,
        reference: 'MQ-222222',
        confirm: true,
      });
      expect(wrong.body).toMatchObject({ result: 'NOT_FOUND', booking: null });
      const unpaid = await scan({
        theaterId: showtime.theaterId,
        reference: hold.body.reference as string,
        confirm: true,
      });
      expect(unpaid.body).toMatchObject({ result: 'NOT_VALID', reason: 'not_paid', admits: null });
      const other = await scan({
        theaterId: showtime.theaterId,
        reference: there.reference,
        confirm: true,
      });
      expect(other.body).toMatchObject({ result: 'WRONG_SHOWTIME', reason: 'other_theater' });
      expect((await checkIn(there.reference)).checked_in_at).toBeNull();
    });
  });

  describe("the gate's showtime (showtimeId)", () => {
    it('refuses a ticket for another showtime of the same theater, admitting nobody', async () => {
      const { reference, code } = await sold(['C2'], early);
      await at(AT_DOOR);

      const other = await scan({
        theaterId: showtime.theaterId,
        showtimeId: showtime.showtimeId,
        code,
      });
      expect(other.status).toBe(200);
      expect(other.body).toMatchObject({
        result: 'WRONG_SHOWTIME',
        reason: 'other_showtime',
        admits: null,
        checkedInAt: null,
        booking: { reference, channel: 'counter', showtime: { id: early.showtimeId } },
      });
      expect((await checkIn(reference)).checked_in_at).toBeNull();
    });

    it("admits a ticket for the gate's showtime, and says the channel", async () => {
      const { reference, code } = await sold(['C3']);
      await at(AT_DOOR);

      const valid = await scan({
        theaterId: showtime.theaterId,
        showtimeId: showtime.showtimeId,
        code,
      });
      expect(valid.body).toMatchObject({
        result: 'VALID',
        admits: 1,
        booking: { reference, channel: 'counter' },
      });
    });

    it('still says refunded before the showtime mismatch', async () => {
      const { reference, code } = await sold(['C4'], early);
      await testApp
        .knex('bookings')
        .where({ reference })
        .update({ status: 'refunded', refunded_at: SALE_TIME });
      await at(AT_DOOR);

      const refunded = await scan({
        theaterId: showtime.theaterId,
        showtimeId: showtime.showtimeId,
        code,
      });
      expect(refunded.body).toMatchObject({ result: 'NOT_VALID', reason: 'refunded' });
    });

    it('rejects a malformed showtimeId', async () => {
      const { code } = await sold(['C5']);
      await at(AT_DOOR);
      for (const showtimeId of [0, -1, 'x', 1.5]) {
        expectError(
          await scan({ theaterId: showtime.theaterId, showtimeId, code }),
          400,
          'VALIDATION_FAILED',
        );
      }
    });
  });

  describe('GET /admin/scans/theaters', () => {
    it('lists the published theaters by name for the box office, never a draft', async () => {
      const draft = await testApp
        .knex('theaters')
        .insert({
          ...(await testApp.knex('theaters').select('*').where({ id: showtime.theaterId }).first()),
          id: undefined,
          name: 'Zz Draft Scan Cinema',
          slug: `zz-draft-scan-${randomUUID().slice(0, 8)}`,
          status: 'draft',
        })
        .returning('id');
      await at(AT_DOOR);
      const response = await testApp
        .http()
        .get('/api/v1/admin/scans/theaters')
        .set('Authorization', scanner.authorization);
      expect(response.status).toBe(200);
      const items = response.body.items as { id: number; name: string; status: string }[];
      const ids = items.map((item) => item.id);
      expect(ids).toEqual(expect.arrayContaining([showtime.theaterId, elsewhere.theaterId]));
      expect(ids).not.toContain((draft[0] as { id: number }).id);
      expect(items.find((item) => item.id === showtime.theaterId)).toEqual({
        id: showtime.theaterId,
        name: expect.any(String),
        status: expect.stringMatching(/^(active|sales_paused)$/),
      });
      const names = items.map((item) => item.name);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    });
  });

  describe('GET /admin/scans/today', () => {
    const today = (theaterId: number | string, authorization = scanner.authorization) =>
      testApp
        .http()
        .get(`/api/v1/admin/scans/today?theaterId=${theaterId}`)
        .set('Authorization', authorization);

    it("lists the theater's showtimes today with seats sold and admitted, and the latest check-ins", async () => {
      const admitted = await sold(['D3', 'D4']);
      await sold(['D5']);
      await sold(['D6'], elsewhere);
      await at(AT_DOOR);
      expect((await scan({ theaterId: showtime.theaterId, code: admitted.code })).body.result).toBe(
        'VALID',
      );

      const response = await today(showtime.theaterId);
      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('private, no-store');
      expect(response.body.cinemaDate).toBe('2026-10-11');
      expect(response.body.theater).toEqual({ id: showtime.theaterId, name: expect.any(String) });
      expect(response.body.showtimes).toEqual([
        expect.objectContaining({
          id: early.showtimeId,
          startTime: '13:00',
          seatsSold: 0,
          seatsAdmitted: 0,
        }),
        expect.objectContaining({
          id: showtime.showtimeId,
          startTime: '19:30',
          startsAt: '2026-10-11T19:30:00+03:00',
          scanOpensAt: '2026-10-11T18:30:00+03:00',
          hall: expect.objectContaining({ id: expect.any(Number), name: expect.any(String) }),
          movie: expect.objectContaining({ id: expect.any(Number), title: expect.any(String) }),
          seatsSold: 3,
          seatsAdmitted: 2,
        }),
      ]);
      expect(response.body.recent).toEqual([
        {
          reference: admitted.reference,
          checkedInAt: '2026-10-11T19:12:40+03:00',
          seats: ['D3', 'D4'],
          seatCount: 2,
          contactName: 'Karim Mostafa',
          showtimeId: showtime.showtimeId,
          scannedBy: { id: scanner.staffUserId, fullName: expect.any(String) },
        },
      ]);
    });

    it('is empty on a day with no showtimes, and answers NOT_FOUND for an unknown theater', async () => {
      await at(new Date('2026-10-13T12:00:00+03:00'));
      const empty = await today(showtime.theaterId);
      expect(empty.status).toBe(200);
      expect(empty.body).toMatchObject({ cinemaDate: '2026-10-13', showtimes: [], recent: [] });
      expectError(await today(999_999), 404, 'NOT_FOUND');
      expectError(await today('x'), 400, 'VALIDATION_FAILED');
    });

    it('is staff only', async () => {
      const anonymous = await testApp
        .http()
        .get(`/api/v1/admin/scans/today?theaterId=${showtime.theaterId}`);
      expect(anonymous.status).toBe(401);
    });
  });

  it('answers NOT_FOUND for an unknown theater and validates the body', async () => {
    const { code } = await sold(['D2']);
    await at(AT_DOOR);
    expectError(await scan({ theaterId: 999_999, code }), 404, 'NOT_FOUND');
    for (const body of [
      { theaterId: showtime.theaterId },
      { theaterId: showtime.theaterId, code, reference: 'MQ-222222' },
      { theaterId: showtime.theaterId, code, confirm: true },
      { theaterId: showtime.theaterId, code: '' },
      { theaterId: showtime.theaterId, code: 'x'.repeat(513) },
      { theaterId: showtime.theaterId, reference: 'MQ-0000' },
      { code },
    ]) {
      expectError(await scan(body), 400, 'VALIDATION_FAILED');
    }
  });
});

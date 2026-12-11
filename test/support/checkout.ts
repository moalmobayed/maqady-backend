import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import type { Response } from 'supertest';
import { registerCustomer } from './customer-auth';
import { expectHold } from './holds';
import type {
  CustomerHoldFixture,
  CustomerHoldOptions,
  PaymentBody,
  PdfPage,
  PdfPaintedPath,
  StoredPayment,
  TestApp,
} from './types';

/**
 * Checkout fixtures for integration tests (U11), through the real routes and services, so every
 * rule, lock and audit row applies. Later units (My Bookings, box office, admin bookings) use
 * them for paid bookings.
 *
 * @example
 * const { customer, reference } = await customerHold(testApp, showtime.showtimeId, ['B2', 'B3']);
 * const paid = await pay(testApp, customer.authorization, reference);
 */

/** The card payment that succeeds at once. */
export const VISA: PaymentBody = { method: 'card', token: 'sim_card_visa' };

/** A new customer, signed in (with `phone` when given), holding `seats` of the showtime. */
export async function customerHold(
  testApp: TestApp,
  showtimeId: number,
  seats: readonly string[],
  options: CustomerHoldOptions = {},
): Promise<CustomerHoldFixture> {
  const customer = await registerCustomer(
    testApp,
    options.fullName === undefined ? {} : { fullName: options.fullName },
  );
  if (options.phone !== undefined) {
    const updated = await testApp
      .http()
      .patch('/api/v1/me')
      .set('Authorization', customer.authorization)
      .send({ phone: options.phone });
    if (updated.status !== 200) {
      throw new Error(`customerHold phone: ${updated.status} ${JSON.stringify(updated.body)}`);
    }
  }
  const hold = await expectHold(testApp, showtimeId, seats, {
    authorization: customer.authorization,
  });
  const row = await testApp
    .knex('bookings')
    .select<{ id: number }[]>('id')
    .where({ reference: hold.reference })
    .first();
  return {
    customer,
    reference: hold.reference,
    bookingId: row!.id,
    hold: hold as unknown as CustomerHoldFixture['hold'],
  };
}

/** `POST /bookings/{ref}/payments` with a new `Idempotency-Key` unless one is given. */
export function pay(
  testApp: TestApp,
  authorization: string,
  reference: string,
  body: PaymentBody = VISA,
  key: string = randomUUID(),
): Promise<Response> {
  return testApp
    .http()
    .post(`/api/v1/bookings/${reference}/payments`)
    .set('Authorization', authorization)
    .set('Idempotency-Key', key)
    .send(body);
}

/** Every `payments` row of a booking (or of every booking), in id order. */
export async function readPayments(knex: Knex, bookingId?: number): Promise<StoredPayment[]> {
  const query = knex('payments')
    .select<StoredPayment[]>(
      'id',
      'booking_id',
      'kind',
      'purpose',
      'method',
      'status',
      'amount',
      'refund_of_payment_id',
      'provider_idempotency_key',
      'provider_reference',
      'card_brand',
      'card_last4',
      'wallet_type',
      'settles_at',
      'completed_at',
    )
    .orderBy('id');
  return bookingId === undefined ? query : query.where({ booking_id: bookingId });
}

/** The objects of an uncompressed pdfkit file, by number, as latin1 text. */
function pdfObjects(pdf: Buffer): Map<number, string> {
  const objects = new Map<number, string>();
  for (const match of pdf.toString('latin1').matchAll(/(?:^|\n)(\d+) 0 obj\n([\s\S]*?)\nendobj/g)) {
    objects.set(Number(match[1]), match[2]!);
  }
  return objects;
}

/** The body of a stream object. */
function streamOf(object: string | undefined): string {
  const match = /\nstream\n([\s\S]*)\nendstream/.exec(object ?? '');
  return match ? match[1]! : '';
}

/** The pages' content streams, in page order, with each page's font names → font objects. */
function pdfPages(pdf: Buffer): PdfPage[] {
  const objects = pdfObjects(pdf);
  const pages: PdfPage[] = [];
  for (const object of objects.values()) {
    if (!/\/Type \/Page\n/.test(object)) continue;
    const contents = /\/Contents (\d+) 0 R/.exec(object);
    const resources = /\/Resources (\d+) 0 R/.exec(object);
    const fontBlock = /\/Font <<([^>]*)>>/.exec(objects.get(Number(resources?.[1])) ?? '');
    const fonts = new Map<string, string>();
    for (const font of (fontBlock?.[1] ?? '').matchAll(/\/(\S+) (\d+) 0 R/g)) {
      fonts.set(font[1]!, objects.get(Number(font[2])) ?? '');
    }
    pages.push({ content: streamOf(objects.get(Number(contents?.[1]))), fonts });
  }
  return pages;
}

/**
 * How a font's codes read as text: an embedded font's `ToUnicode` map (two-byte codes, as
 * pdfkit writes them in one `bfrange` array per 256 glyphs), else WinAnsi bytes (a built-in
 * font such as Helvetica).
 */
function fontDecoder(font: string, objects: Map<number, string>): (hex: string) => string {
  const toUnicode = /\/ToUnicode (\d+) 0 R/.exec(font);
  if (!toUnicode) return (hex) => Buffer.from(hex, 'hex').toString('latin1');
  const map = new Map<number, string>();
  const cmap = streamOf(objects.get(Number(toUnicode[1])));
  for (const range of cmap.matchAll(/<([0-9a-fA-F]+)>\s*<[0-9a-fA-F]+>\s*\[([^\]]*)\]/g)) {
    let code = parseInt(range[1]!, 16);
    for (const value of range[2]!.matchAll(/<([0-9a-fA-F]*)>/g)) {
      map.set(code, Buffer.from(value[1]!, 'hex').swap16().toString('utf16le'));
      code += 1;
    }
  }
  return (hex) => {
    let text = '';
    for (let at = 0; at + 4 <= hex.length; at += 4) {
      text += map.get(parseInt(hex.slice(at, at + 4), 16)) ?? '\ufffd';
    }
    return text;
  };
}

/**
 * The text runs of an uncompressed pdfkit file, one per line it drew: each `[<hex> n <hex>] TJ`
 * (or `<hex> Tj`) of the pages' content, decoded through the font in use (an embedded font's
 * `ToUnicode` map, or WinAnsi for a built-in one), the kerning numbers left out. Enough to
 * assert what a ticket says without a PDF-parsing dependency.
 */
export function pdfTextRuns(pdf: Buffer): string[] {
  const objects = pdfObjects(pdf);
  const runs: string[] = [];
  for (const page of pdfPages(pdf)) {
    const decoders = new Map(
      [...page.fonts].map(([name, font]) => [name, fontDecoder(font, objects)] as const),
    );
    let decode = (hex: string) => Buffer.from(hex, 'hex').toString('latin1');
    for (const match of page.content.matchAll(
      /\/(\S+) [0-9.]+ Tf|\[((?:<[0-9a-fA-F]*>|\s|-?[0-9.]+)*)\]\s*TJ|<([0-9a-fA-F]*)>\s*Tj/g,
    )) {
      if (match[1] !== undefined) {
        decode = decoders.get(match[1]) ?? decode;
        continue;
      }
      const hexes =
        match[2] !== undefined
          ? [...match[2].matchAll(/<([0-9a-fA-F]*)>/g)].map((m) => m[1]!)
          : [match[3]!];
      runs.push(hexes.map(decode).join(''));
    }
  }
  return runs;
}

/** How many rectangles (`re` operators) the pages' content draws. */
export function pdfRectangleCount(pdf: Buffer): number {
  return pdfPages(pdf).reduce(
    (count, page) =>
      count +
      [...page.content.matchAll(/(?:^|\s)-?[0-9.]+ -?[0-9.]+ -?[0-9.]+ -?[0-9.]+ re(?=\s)/g)]
        .length,
    0,
  );
}

/**
 * Every path the pages paint, in order, with the colours in force when it was painted (pdfkit
 * sets a path's colour after building it, just before the paint operator).
 */
export function pdfPaintedPaths(pdf: Buffer): PdfPaintedPath[] {
  const paths: PdfPaintedPath[] = [];
  const hex = (values: string[]) =>
    `#${values
      .map((v) =>
        Math.round(Number(v) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  for (const page of pdfPages(pdf)) {
    let fill = '#000000';
    let stroke = '#000000';
    let subpaths = 0;
    let rectangles = 0;
    for (const line of page.content.split('\n')) {
      const parts = line.trim().split(/\s+/);
      const operator = parts[parts.length - 1];
      if (operator === 'scn' && parts.length === 4) fill = hex(parts.slice(0, 3));
      else if (operator === 'SCN' && parts.length === 4) stroke = hex(parts.slice(0, 3));
      else if (operator === 'h') subpaths += 1;
      else if (operator === 're') rectangles += 1;
      else if (['f', 'f*', 'S', 'B', 'B*', 'n'].includes(operator ?? '')) {
        paths.push({ paint: operator!, fill, stroke, subpaths, rectangles });
        subpaths = 0;
        rectangles = 0;
      }
    }
  }
  return paths;
}

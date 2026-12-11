import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
// pdfkit loads its built-in fonts lazily through a `#standard-fonts/*` subpath import, which
// Vercel's file tracer does not follow, so the deployed function shipped without them and every
// ticket failed. pdfkit still opens every document in Helvetica before the brand fonts take over,
// so requiring the built-in fonts by their public path keeps the tracer shipping them.
import 'pdfkit/standard-fonts/Helvetica';
import 'pdfkit/standard-fonts/HelveticaBold';
import { create as createQrCode } from 'qrcode';
import { formatMoneyDisplay } from '../../common/money/money';
import { formatCairoDisplay } from '../../common/time/time';
import type {
  PrintableTicket,
  TicketBrandFonts,
  TicketField,
  TicketSeat,
  TicketSeatGroup,
  TicketSeatMap,
  TicketTextStyle,
} from './types';

/** A5 portrait, in PDF points. */
const PAGE_WIDTH = 419.53;
const PAGE_HEIGHT = 595.28;
const MARGIN = 28;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;

/** The brand (maqady-frontend): near-black, the orange accent, stone greys; square corners. */
const INK = '#0b0a09';
const INK_SOFT = '#151311';
const ORANGE = '#F2601E';
const TEXT = '#1c1917';
const MUTED = '#78716c';
const HAIRLINE = '#e7e5e4';
const SEAT_OUTLINE = '#a8a29e';
const SCREEN_FILL = '#d6d3d1';

const HEADER_HEIGHT = 58;
const ACCENT_HEIGHT = 3;
const POSTER_WIDTH = 78;
const POSTER_HEIGHT = 117;
/** The stub (QR code and seat map) and the footer are pinned to the bottom of the page. */
const FOOTER_TOP = PAGE_HEIGHT - 50;
const QR_SIZE = 132;
const QR_QUIET_ZONE_MODULES = 4;
const STUB_TOP = FOOTER_TOP - 24 - QR_SIZE;
const SEAT_MAP_GAP = 20;

const ZONE_NAMES = { front: 'Front', middle: 'Middle', back: 'Back' } as const;
const POLICY_LINE =
  "This booking can't be cancelled or refunded. If you can't make it, contact the cinema before the showtime.";
const SITE = 'maqady.vercel.app';

const DISPLAY = 'Maqady-Display';
const BODY = 'Maqady-Body';
const BODY_BOLD = 'Maqady-Body-SemiBold';
const MONO = 'Maqady-Mono';

const LABEL: TicketTextStyle = { font: BODY_BOLD, size: 6.5, color: MUTED, spacing: 1.1 };
const VALUE: TicketTextStyle = { font: BODY_BOLD, size: 11.5, color: TEXT };

/**
 * Characters the PDF's built-in Helvetica (WinAnsi) can draw: printable ASCII, Latin-1 and the
 * few extra WinAnsi punctuation marks. v1 data is English (PRD "Out of scope": Arabic names and
 * titles), so anything else is printed as `?` rather than as garbage.
 */
const WIN_ANSI =
  /[^\x20-\x7e\u00a0-\u00ff\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192\u02c6\u02dc\u2013\u2014\u2018-\u201a\u201c-\u201e\u2020-\u2022\u2026\u2030\u2039\u203a\u20ac\u2122]/g;

/** WinAnsi characters the brand's body font (Instrument Sans) has no glyph for. */
const MISSING_IN_BRAND_FONTS =
  /[\u00a4\u00a6\u00ac\u00b1\u00b2\u00b3\u00b5\u00b9\u00bc-\u00be\u0192\u2020\u2021]/g;

/** Text as Helvetica can draw it: every other character becomes `?`. */
export function winAnsiText(value: string): string {
  return value.replace(WIN_ANSI, '?');
}

/**
 * Text as every brand font can draw it: WinAnsi (so an Arabic name prints as `?`, as before,
 * rather than as empty boxes: the brand fonts have no Arabic), less the few symbols the body font
 * lacks; a soft hyphen is dropped.
 */
function printable(value: string): string {
  return winAnsiText(value)
    .replace(/\u00ad/g, '')
    .replace(MISSING_IN_BRAND_FONTS, '?');
}

let brandFonts: TicketBrandFonts | undefined;

/**
 * The brand fonts (SIL OFL, copied from maqady-frontend), read once per process. Each path is a
 * literal under `__dirname` so Vercel's file tracer ships the files; `nest build` copies them
 * into `dist` (`nest-cli.json` assets).
 */
function loadBrandFonts(): TicketBrandFonts {
  brandFonts ??= {
    display: readFileSync(join(__dirname, 'assets', 'fonts', 'big-shoulders-800.ttf')),
    body: readFileSync(join(__dirname, 'assets', 'fonts', 'instrument-sans-400.ttf')),
    bodyBold: readFileSync(join(__dirname, 'assets', 'fonts', 'instrument-sans-600.ttf')),
    mono: readFileSync(join(__dirname, 'assets', 'fonts', 'jetbrains-mono-600.ttf')),
  };
  return brandFonts;
}

/**
 * The PDF ticket (PRD "Tickets and QR codes": movie, theater, hall, date, time, seats, reference
 * and QR code), built on demand with pdfkit (design §7.9) in Maqady's brand: the dark header
 * with the wordmark, the poster beside the title, the details as label and value pairs, then a
 * stub with the QR code and the hall's seat map (the booked seats in orange), and the footer.
 * One A5 page whatever the data: long text is cut to its lines with an ellipsis.
 *
 * Text stays text, in the embedded brand fonts (subset), so it can be searched and copied. The QR
 * code is drawn as one filled square per dark module, from `qrcode`'s matrix, so it scans at any
 * zoom; it is the only thing drawn with rectangles (`re`): every other shape is a path. The
 * content is left uncompressed (a ticket is a few tens of KB). `now` is its creation date.
 */
export function renderTicketPdf(ticket: PrintableTicket, now: Date): Promise<Buffer> {
  const document = new PDFDocument({
    size: 'A5',
    layout: 'portrait',
    margin: 0,
    compress: false,
    info: {
      Title: `Maqady ticket ${ticket.reference}`,
      Author: 'Maqady',
      Subject: winAnsiText(ticket.movieTitle),
      CreationDate: now,
      ModDate: now,
    },
  });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
  });
  const fonts = loadBrandFonts();
  document.registerFont(DISPLAY, fonts.display);
  document.registerFont(BODY, fonts.body);
  document.registerFont(BODY_BOLD, fonts.bodyBold);
  document.registerFont(MONO, fonts.mono);

  drawHeader(document, ticket);
  const heroBottom = drawHero(document, ticket, HEADER_HEIGHT + ACCENT_HEIGHT + 18);
  drawDetails(document, ticket, heroBottom + 16);
  drawStub(document, ticket);
  drawFooter(document);

  document.end();
  return done;
}

/** The dark band: the wordmark and its orange dot, `E-TICKET` and the reference; the accent. */
function drawHeader(document: PDFKit.PDFDocument, ticket: PrintableTicket): void {
  box(document, 0, 0, PAGE_WIDTH, HEADER_HEIGHT);
  document.fill(INK);
  box(document, 0, HEADER_HEIGHT, PAGE_WIDTH, ACCENT_HEIGHT);
  document.fill(ORANGE);

  const size = 25;
  const spacing = size * 0.12;
  document.font(DISPLAY).fontSize(size);
  const y = (HEADER_HEIGHT - document.currentLineHeight()) / 2 + 1;
  document.fillColor('#ffffff').text('MAQADY', MARGIN, y, {
    characterSpacing: spacing,
    lineBreak: false,
  });
  const dotX = MARGIN + document.widthOfString('MAQADY', { characterSpacing: spacing }) + spacing;
  document.fillColor(ORANGE).text('.', dotX, y, { lineBreak: false });

  const right = { width: 160, align: 'right' as const, lineBreak: false };
  write(
    document,
    'E-TICKET',
    PAGE_WIDTH - MARGIN - 160,
    17,
    {
      font: BODY_BOLD,
      size: 8,
      color: ORANGE,
      spacing: 2.2,
    },
    right,
  );
  write(
    document,
    ticket.reference,
    PAGE_WIDTH - MARGIN - 160,
    30,
    {
      font: MONO,
      size: 10,
      color: '#ffffff',
    },
    right,
  );
}

/**
 * The poster (when there is one) beside the title, the age rating, the cinema and its address.
 * Returns where it ends.
 */
function drawHero(document: PDFKit.PDFDocument, ticket: PrintableTicket, top: number): number {
  let x = MARGIN;
  let posterBottom = top;
  if (ticket.posterImage) {
    document.image(ticket.posterImage, MARGIN, top, {
      cover: [POSTER_WIDTH, POSTER_HEIGHT],
      align: 'center',
      valign: 'center',
    });
    x = MARGIN + POSTER_WIDTH + 16;
    posterBottom = top + POSTER_HEIGHT;
  }
  const width = PAGE_WIDTH - MARGIN - x;

  let y = top - 4;
  y += block(document, ticket.movieTitle, x, y, width, 2, {
    font: DISPLAY,
    size: 26,
    color: INK,
  });
  y += 5;
  y += tag(document, `Rated ${ticket.ageRating}`, x, y) + 14;
  y += block(document, 'CINEMA', x, y, width, 1, LABEL) + 2;
  y += block(document, ticket.theaterName, x, y, width, 1, { ...VALUE, size: 12.5 }) + 1;
  y += block(
    document,
    `${ticket.theaterAddress}, ${ticket.theaterDistrict}, ${ticket.theaterCity}`,
    x,
    y,
    width,
    2,
    { font: BODY, size: 9, color: MUTED },
  );
  return Math.max(posterBottom, y);
}

/** A hairline, then Date, Time, Hall / Seats / Admits, Total, Booking ref. */
function drawDetails(document: PDFKit.PDFDocument, ticket: PrintableTicket, top: number): void {
  hairline(document, MARGIN, top, CONTENT_WIDTH);
  const display = formatCairoDisplay(ticket.startsAt);
  const split = display.lastIndexOf(', ');
  const column = CONTENT_WIDTH / 3;
  const columns = [MARGIN, MARGIN + column, MARGIN + 2 * column];

  let y = top + 14;
  y += row(document, y, columns, column, [
    { label: 'DATE', value: display.slice(0, split), style: VALUE },
    { label: 'TIME', value: display.slice(split + 2), style: VALUE },
    { label: 'HALL', value: ticket.hallName, style: VALUE },
  ]);
  y += field(document, columns[0]!, y, CONTENT_WIDTH, 'SEATS', seatsText(ticket.seats), VALUE, 2);
  row(document, y, columns, column, [
    {
      label: 'ADMITS',
      value: `${ticket.admits} ${ticket.admits === 1 ? 'person' : 'people'}`,
      style: VALUE,
    },
    { label: 'TOTAL', value: formatMoneyDisplay(ticket.total), style: VALUE },
    { label: 'BOOKING REF', value: ticket.reference, style: { ...VALUE, font: MONO } },
  ]);
}

/** The tear line, the QR code with its caption, and the seat map beside it. */
function drawStub(document: PDFKit.PDFDocument, ticket: PrintableTicket): void {
  const tearY = STUB_TOP - 14;
  document
    .moveTo(MARGIN, tearY)
    .lineTo(PAGE_WIDTH - MARGIN, tearY)
    .dash(3, { space: 3 })
    .lineWidth(0.75)
    .stroke(SEAT_OUTLINE)
    .undash();

  drawQrCode(document, ticket.qrCode, MARGIN, STUB_TOP);
  write(document, 'SCAN AT THE ENTRANCE', MARGIN, STUB_TOP + QR_SIZE + 2, LABEL, {
    width: QR_SIZE,
    align: 'center',
    lineBreak: false,
  });

  const x = MARGIN + QR_SIZE + SEAT_MAP_GAP;
  const width = PAGE_WIDTH - MARGIN - x;
  if (ticket.seatMap) {
    drawSeatMap(document, ticket.seatMap, x, STUB_TOP + 4, width, QR_SIZE + 8);
  } else {
    write(
      document,
      'Show this QR code at the entrance.',
      x,
      STUB_TOP + QR_SIZE / 2 - 14,
      {
        ...VALUE,
        size: 10,
      },
      { width },
    );
  }
}

/**
 * The hall in a `width` × `height` box: the screen at the top, one square per seat in its row
 * and column (gaps left empty, aisles as wider spaces), the row letters at the left, and a
 * legend. Booked seats are one orange-filled path, the others one outlined path.
 */
function drawSeatMap(
  document: PDFKit.PDFDocument,
  map: TicketSeatMap,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const seatsPerRow = map.rows[0]?.cells.length ?? 0;
  if (seatsPerRow === 0) return;
  const aisles = map.aisleAfter.filter((after) => after > 0 && after < seatsPerRow);
  const labelWidth = 9;
  const screenHeight = 18;
  const legendHeight = 14;
  const units = seatsPerRow + aisles.length * 0.8;
  const cell = Math.min(
    11,
    (width - 2 * labelWidth) / units,
    (height - screenHeight - legendHeight) / map.rows.length,
  );
  const gridWidth = units * cell;
  const left = x + (width - gridWidth) / 2;
  const square = cell * 0.74;
  const inset = (cell - square) / 2;

  // The screen: a slightly wider band at the front, then its label.
  const screenWidth = gridWidth * 0.8;
  const screenLeft = left + (gridWidth - screenWidth) / 2;
  document
    .polygon(
      [screenLeft, y],
      [screenLeft + screenWidth, y],
      [screenLeft + screenWidth - 4, y + 3],
      [screenLeft + 4, y + 3],
    )
    .fill(SCREEN_FILL);
  write(
    document,
    'SCREEN',
    left,
    y + 5,
    { ...LABEL, size: 5.5, spacing: 2 },
    {
      width: gridWidth,
      align: 'center',
      lineBreak: false,
    },
  );

  const top = y + screenHeight;
  const booked: [number, number][] = [];
  const free: [number, number][] = [];
  map.rows.forEach((row, rowIndex) => {
    const rowY = top + rowIndex * cell;
    write(
      document,
      row.label,
      left - labelWidth - 1,
      rowY + cell / 2 - 3,
      {
        font: BODY_BOLD,
        size: 5.5,
        color: MUTED,
      },
      { width: labelWidth, align: 'right', lineBreak: false },
    );
    row.cells.forEach((kind, index) => {
      if (kind === 'gap') return;
      const before = aisles.filter((after) => after <= index).length;
      const seatX = left + (index + before * 0.8) * cell + inset;
      (kind === 'booked' ? booked : free).push([seatX, rowY + inset]);
    });
  });
  for (const [seatX, seatY] of free) box(document, seatX, seatY, square, square);
  if (free.length > 0) document.lineWidth(0.5).stroke(SEAT_OUTLINE);
  for (const [seatX, seatY] of booked) box(document, seatX, seatY, square, square);
  if (booked.length > 0) document.fill(ORANGE);

  const legendY = top + map.rows.length * cell + 5;
  box(document, left, legendY + 1, 6, 6);
  document.fill(ORANGE);
  write(
    document,
    'Your seats',
    left + 10,
    legendY,
    { font: BODY, size: 7, color: MUTED },
    {
      lineBreak: false,
    },
  );
}

/** The orange rule, the policy and the site. */
function drawFooter(document: PDFKit.PDFDocument): void {
  box(document, MARGIN, FOOTER_TOP, CONTENT_WIDTH, 1.5);
  document.fill(ORANGE);
  const siteWidth = 90;
  write(
    document,
    POLICY_LINE,
    MARGIN,
    FOOTER_TOP + 8,
    { font: BODY, size: 7, color: MUTED },
    {
      width: CONTENT_WIDTH - siteWidth - 12,
      lineGap: 1,
    },
  );
  write(
    document,
    SITE,
    PAGE_WIDTH - MARGIN - siteWidth,
    FOOTER_TOP + 8,
    {
      font: BODY_BOLD,
      size: 8,
      color: INK_SOFT,
    },
    { width: siteWidth, align: 'right', lineBreak: false },
  );
}

/** Seats in label order, the zone after each run of seats in it: `C4, C5 (Middle) · F7 (Back)`. */
function seatsText(seats: readonly TicketSeat[]): string {
  const groups: TicketSeatGroup[] = [];
  for (const seat of seats) {
    const last = groups[groups.length - 1];
    if (last && last.zone === seat.zone) last.labels.push(seat.label);
    else groups.push({ zone: seat.zone, labels: [seat.label] });
  }
  return groups
    .map((group) => `${group.labels.join(', ')} (${ZONE_NAMES[group.zone]})`)
    .join(' · ');
}

/** One row of label and value pairs (values of up to two lines), one per column; its height. */
function row(
  document: PDFKit.PDFDocument,
  y: number,
  columns: readonly number[],
  columnWidth: number,
  fields: readonly TicketField[],
): number {
  let height = 0;
  fields.forEach(({ label, value, style }, index) => {
    const used = field(document, columns[index]!, y, columnWidth - 10, label, value, style, 2);
    height = Math.max(height, used);
  });
  return height;
}

/** A label over its value (at most `lines` lines); returns the height used, gap included. */
function field(
  document: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  label: string,
  value: string,
  style: TicketTextStyle,
  lines: number,
): number {
  const labelHeight = block(document, label, x, y, width, 1, LABEL) + 2;
  return labelHeight + block(document, value, x, y + labelHeight, width, lines, style) + 10;
}

/** Text cut to `lines` lines with an ellipsis; returns the height it took. */
function block(
  document: PDFKit.PDFDocument,
  value: string,
  x: number,
  y: number,
  width: number,
  lines: number,
  style: TicketTextStyle,
): number {
  apply(document, style);
  const text = printable(value);
  const options = { width, characterSpacing: style.spacing ?? 0 };
  const lineHeight = document.currentLineHeight(true);
  const height = Math.min(document.heightOfString(text, options), lines * lineHeight);
  document.text(text, x, y, { ...options, height: height + 0.5, ellipsis: true });
  return height;
}

/** The age rating in an orange outline; returns its height. */
function tag(document: PDFKit.PDFDocument, value: string, x: number, y: number): number {
  const style: TicketTextStyle = { font: BODY_BOLD, size: 7.5, color: ORANGE, spacing: 0.6 };
  apply(document, style);
  const text = printable(value);
  const width = document.widthOfString(text, { characterSpacing: 0.6 }) + 10;
  const height = document.currentLineHeight() + 5;
  box(document, x, y, width, height);
  document.lineWidth(0.75).stroke(ORANGE);
  write(document, value, x + 5, y + 3, style, { lineBreak: false });
  return height;
}

/** Text in a style at (`x`, `y`). */
function write(
  document: PDFKit.PDFDocument,
  value: string,
  x: number,
  y: number,
  style: TicketTextStyle,
  options: PDFKit.Mixins.TextOptions = {},
): void {
  apply(document, style);
  document.text(printable(value), x, y, { characterSpacing: style.spacing ?? 0, ...options });
}

function apply(document: PDFKit.PDFDocument, style: TicketTextStyle): void {
  document.font(style.font).fontSize(style.size).fillColor(style.color);
}

/** A square-cornered box as a path (never `re`: rectangles are the QR code's). */
function box(document: PDFKit.PDFDocument, x: number, y: number, width: number, height: number) {
  document.polygon([x, y], [x + width, y], [x + width, y + height], [x, y + height]);
}

function hairline(document: PDFKit.PDFDocument, x: number, y: number, width: number): void {
  document
    .moveTo(x, y)
    .lineTo(x + width, y)
    .lineWidth(0.75)
    .stroke(HAIRLINE);
}

/**
 * Draws the QR code of `payload` in a `QR_SIZE` square at (`x`, `y`), quiet zone included: one
 * rectangle per dark module, filled at once. Nothing else on the page is a rectangle.
 */
function drawQrCode(document: PDFKit.PDFDocument, payload: string, x: number, y: number): void {
  const { modules } = createQrCode(payload, { errorCorrectionLevel: 'M' });
  const count = modules.size + 2 * QR_QUIET_ZONE_MODULES;
  const cell = QR_SIZE / count;
  for (let rowIndex = 0; rowIndex < modules.size; rowIndex += 1) {
    for (let column = 0; column < modules.size; column += 1) {
      if (!modules.get(rowIndex, column)) continue;
      document.rect(
        x + (column + QR_QUIET_ZONE_MODULES) * cell,
        y + (rowIndex + QR_QUIET_ZONE_MODULES) * cell,
        cell,
        cell,
      );
    }
  }
  document.fillColor('black').fill();
}

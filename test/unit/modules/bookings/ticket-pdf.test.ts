import sharp from 'sharp';
import { money } from '../../../../src/common/money/money';
import { renderTicketPdf, winAnsiText } from '../../../../src/modules/bookings/ticket-pdf';
import { ticketSeatMap } from '../../../../src/modules/bookings/ticket-seat-map';
import type { PrintableTicket } from '../../../../src/modules/bookings/types';
import { pdfPaintedPaths, pdfRectangleCount, pdfTextRuns } from '../../../support/checkout';

const ORANGE = '#f2601e';

const TICKET: PrintableTicket = {
  bookingId: 100,
  reference: 'MQ-7K3P9Q',
  customerId: 12,
  contactName: null,
  contactEmail: null,
  contactPhone: null,
  movieTitle: 'Café Société',
  ageRating: '16+',
  poster: null,
  theaterName: 'المنارة Zamalek',
  theaterAddress: '26th of July St',
  theaterDistrict: 'Zamalek',
  theaterCity: 'Cairo',
  hallId: 3,
  hallName: 'Hall 1',
  startsAt: new Date('2026-10-16T19:30:00+03:00'),
  endsAt: new Date('2026-10-16T21:30:00+03:00'),
  cinemaDate: '2026-10-16',
  seats: [{ label: 'A1', zone: 'front' }],
  admits: 1,
  total: money(15000),
  qrCode: 'MQ1.MQ-7K3P9Q.1.Rk2xV9bQm4Tz8LpW3nYc1A',
  posterImage: null,
  seatMap: null,
};

/** A 4-row hall of 10 seats with one gap: 39 seats. */
const SEAT_MAP = ticketSeatMap(
  {
    seatsPerRow: 10,
    rows: ['A', 'B', 'C', 'D'].map((label, index) => ({ index, label, zone: 'middle' as const })),
    seatMarks: [{ rowLabel: 'D', seatNumber: 10, kind: 'no_seat' }],
    aisleAfter: [4, 6],
  },
  ['C4', 'C5'],
);

function posterJpeg(): Promise<Buffer> {
  return sharp({ create: { width: 60, height: 90, channels: 3, background: '#7a2e2e' } })
    .jpeg()
    .toBuffer();
}

describe('the PDF ticket', () => {
  it('keeps Latin-1 and WinAnsi punctuation and prints anything else as ?', () => {
    expect(winAnsiText('Café · “Société” — €5')).toBe('Café · “Société” — €5');
    expect(winAnsiText('المنارة Zamalek')).toBe('??????? Zamalek');
    expect(winAnsiText('🎬 Film')).toBe('?? Film');
  });

  it('draws the details as text and the QR code as rectangles, with its title and creation date', async () => {
    const now = new Date('2026-10-10T07:00:00Z');
    const pdf = await renderTicketPdf(TICKET, now);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    const runs = pdfTextRuns(pdf);
    for (const expected of [
      'Café Société',
      'Rated 16+',
      '??????? Zamalek',
      '26th of July St, Zamalek, Cairo',
      'Hall 1',
      'Fri 16 Oct 2026',
      '19:30',
      'A1 (Front)',
      'EGP 150',
      'MQ-7K3P9Q',
    ]) {
      expect(runs).toContain(expected);
    }
    // The QR code is the only thing drawn with rectangles: one per dark module.
    expect(pdfRectangleCount(pdf)).toBeGreaterThan(100);
    const raw = pdf.toString('latin1');
    // pdfkit writes each info value as an object of its own: `(Maqady ticket …)`.
    expect(raw).toContain('(Maqady ticket MQ-7K3P9Q)');
    expect(raw).toContain('(D:20261010070000Z)');
  });

  it("carries Maqady's branding: the wordmark and its orange dot, the brand fonts, the labels and the footer", async () => {
    const pdf = await renderTicketPdf(TICKET, new Date('2026-10-10T07:00:00Z'));
    const runs = pdfTextRuns(pdf);
    for (const expected of [
      'MAQADY',
      '.',
      'E-TICKET',
      'DATE',
      'TIME',
      'CINEMA',
      'HALL',
      'SEATS',
      'ADMITS',
      'TOTAL',
      'BOOKING REF',
      'maqady.vercel.app',
    ]) {
      expect(runs).toContain(expected);
    }
    const raw = pdf.toString('latin1');
    for (const font of ['BigShouldersDisplay', 'InstrumentSans', 'JetBrainsMono']) {
      expect(raw).toMatch(new RegExp(`/BaseFont /[A-Z]{6}\\+${font}`));
    }
    // The dark header band, and the orange accents.
    const fills = pdfPaintedPaths(pdf).filter((path) => path.paint === 'f');
    expect(fills.map((path) => path.fill)).toContain('#0b0a09');
    expect(fills.map((path) => path.fill)).toContain(ORANGE);
  });

  it('embeds the movie poster as an image when there is one', async () => {
    const without = await renderTicketPdf(TICKET, new Date());
    const withPoster = await renderTicketPdf(
      { ...TICKET, posterImage: await posterJpeg() },
      new Date(),
    );

    expect(without.toString('latin1')).not.toContain('/Subtype /Image');
    expect(withPoster.toString('latin1')).toContain('/Subtype /Image');
    expect(withPoster.toString('latin1')).toContain('/Filter /DCTDecode');
    expect(pdfTextRuns(withPoster)).toContain('Café Société');
  });

  it("draws the hall's seat map under a screen, the booked seats filled orange and the others outlined", async () => {
    const pdf = await renderTicketPdf(
      {
        ...TICKET,
        seats: [
          { label: 'C4', zone: 'middle' },
          { label: 'C5', zone: 'middle' },
        ],
        admits: 2,
        seatMap: SEAT_MAP,
      },
      new Date(),
    );

    const runs = pdfTextRuns(pdf);
    for (const expected of ['SCREEN', 'A', 'B', 'C', 'D', 'C4, C5 (Middle)']) {
      expect(runs).toContain(expected);
    }
    const paths = pdfPaintedPaths(pdf);
    const booked = paths.filter(
      (path) => path.paint === 'f' && path.fill === ORANGE && path.subpaths === 2,
    );
    expect(booked).toHaveLength(1);
    const free = paths.filter((path) => path.paint === 'S' && path.subpaths === 37);
    expect(free).toHaveLength(1);
  });

  it('fits ten seats, a long title and a long address on one page', async () => {
    const seats = ['F1', 'F2', 'F3', 'F4', 'F5', 'G1', 'G2', 'G3', 'G4', 'G5'].map((label) => ({
      label,
      zone: label.startsWith('F') ? ('middle' as const) : ('back' as const),
    }));
    const pdf = await renderTicketPdf(
      {
        ...TICKET,
        movieTitle: 'The Extraordinarily Long Title of a Film That Goes On and On Forever and Ever',
        theaterAddress:
          'Building 12, Floor 3, Mall of the Universe, 90th Street North, Fifth Settlement'.repeat(
            2,
          ),
        seats,
        admits: 10,
        seatMap: SEAT_MAP,
        posterImage: await posterJpeg(),
      },
      new Date(),
    );
    expect(pdf.toString('latin1').match(/\/Type \/Page\n/g)).toHaveLength(1);
  });
});

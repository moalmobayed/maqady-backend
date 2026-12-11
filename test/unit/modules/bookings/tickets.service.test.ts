import { Logger } from '@nestjs/common';
import { resolveException } from '../../../../src/common/errors/error-mapping';
import { AppError } from '../../../../src/common/errors/app-error';
import type { BookingsRepository } from '../../../../src/modules/bookings/bookings.repository';
import type { QrCodeService } from '../../../../src/modules/bookings/qr-code.service';
import { TicketsService } from '../../../../src/modules/bookings/tickets.service';
import type { CatalogReadService } from '../../../../src/modules/catalog/catalog-read.service';
import type { HallReadService } from '../../../../src/modules/halls/hall-read.service';
import type { MediaService } from '../../../../src/modules/media/media.service';
import type { MessagingService } from '../../../../src/modules/messaging/messaging.service';
import type { ShowtimeReadService } from '../../../../src/modules/showtimes/showtime-read.service';
import type { TheaterReadService } from '../../../../src/modules/theaters/theater-read.service';
import { pdfPaintedPaths, pdfTextRuns } from '../../../support/checkout';
import { TestClock } from '../../../support/clock';
import { jpeg } from '../../../support/media-fixtures';

const NOW = new Date('2026-10-10T10:00:00Z');
const POSTER = { id: 5, variants: {} };

describe('TicketsService.queueTickets', () => {
  it('sends to another address one booking at a time only, before reading anything', async () => {
    const bookings = { findByIds: jest.fn() };
    const service = new TicketsService(
      bookings as unknown as BookingsRepository,
      ...([{}, {}, {}, {}, {}, {}, {}, {}] as unknown as [
        never,
        never,
        never,
        never,
        never,
        never,
        never,
        never,
      ]),
    );
    const caught = await service
      .queueTickets([1, 2], { sms: false, emailTo: 'mona@example.com' })
      .catch((e: unknown) => e);
    expect(resolveException(caught)).toMatchObject({ status: 500, code: 'INTERNAL' });
    expect(bookings.findByIds).not.toHaveBeenCalled();
  });
});

describe('TicketsService.ticketPdf', () => {
  const row = {
    id: 100,
    reference: 'MQ-7K3P9Q',
    status: 'confirmed',
    customer_id: 12,
    showtime_id: 7,
    hold_expires_at: null,
    has_declined_payment: false,
    qr_version: 1,
    contact_name: 'Mona Adel',
    contact_email: 'mona@example.com',
    contact_phone: null,
    seat_count: 2,
    total_amount: 30000,
    currency: 'EGP',
  };
  const view = {
    id: 7,
    theaterId: 2,
    movieId: 9,
    hallId: 3,
    hallName: 'Hall 1',
    startsAt: new Date('2026-10-16T16:30:00Z'),
    endsAt: new Date('2026-10-16T18:30:00Z'),
    cinemaDate: '2026-10-16',
  };
  const layout = {
    hallId: 3,
    seatsPerRow: 8,
    rows: ['A', 'B', 'C', 'D'].map((label, index) => ({ index, label, zone: 'middle' })),
    seatMarks: [],
    aisleAfter: [4],
  };
  let media: { printableImage: jest.Mock };
  let halls: { findLayouts: jest.Mock };
  let service: TicketsService;

  beforeEach(() => {
    media = { printableImage: jest.fn() };
    halls = { findLayouts: jest.fn().mockResolvedValue(new Map([[3, layout]])) };
    const bookings = {
      findByReference: jest.fn().mockResolvedValue(row),
      seatsOf: jest.fn().mockResolvedValue([
        { booking_id: 100, seat_label: 'C4', zone: 'middle' },
        { booking_id: 100, seat_label: 'C5', zone: 'middle' },
      ]),
    };
    const showtimes = { findByIds: jest.fn().mockResolvedValue(new Map([[7, view]])) };
    const theaters = {
      findByIds: jest.fn().mockResolvedValue(
        new Map([
          [
            2,
            {
              name: 'Zamalek Cinema',
              address: '26th of July St',
              district: 'Zamalek',
              city: 'Cairo',
            },
          ],
        ]),
      ),
    };
    const catalog = {
      findMoviesByIds: jest
        .fn()
        .mockResolvedValue(new Map([[9, { title: 'Naseeb', ageRating: '12+', poster: POSTER }]])),
    };
    const qrCodes = { payloadFor: jest.fn().mockReturnValue('MQ1.MQ-7K3P9Q.1.sig') };
    service = new TicketsService(
      bookings as unknown as BookingsRepository,
      showtimes as unknown as ShowtimeReadService,
      theaters as unknown as TheaterReadService,
      catalog as unknown as CatalogReadService,
      halls as unknown as HallReadService,
      media as unknown as MediaService,
      {} as MessagingService,
      qrCodes as unknown as QrCodeService,
      new TestClock(NOW),
    );
  });

  afterEach(() => jest.restoreAllMocks());

  it("prints the movie's poster and the hall's seat map with the booked seats", async () => {
    media.printableImage.mockResolvedValue(await jpeg(30, 45, '#222222'));

    const file = await service.ticketPdf('MQ-7K3P9Q', { kind: 'owner', customerId: 12 });

    expect(media.printableImage).toHaveBeenCalledWith(POSTER);
    expect(halls.findLayouts).toHaveBeenCalledWith([3]);
    const pdf = file.body;
    expect(pdf.toString('latin1')).toContain('/Subtype /Image');
    expect(pdfTextRuns(pdf)).toContain('SCREEN');
    expect(
      pdfPaintedPaths(pdf).filter((path) => path.fill === '#f2601e' && path.subpaths === 2),
    ).toHaveLength(1);
  });

  it('still prints the ticket without the poster when it cannot be read, and logs why without PII', async () => {
    media.printableImage.mockRejectedValue(
      new AppError('STORAGE_UNAVAILABLE', undefined, null, { cause: new Error('timeout') }),
    );
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    const file = await service.ticketPdf('MQ-7K3P9Q', { kind: 'owner', customerId: 12 });

    expect(file.body.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(file.body.toString('latin1')).not.toContain('/Subtype /Image');
    expect(pdfTextRuns(file.body)).toContain('Naseeb');
    expect(warn).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(warn.mock.calls[0]);
    expect(logged).toContain('100');
    expect(logged).toContain('STORAGE_UNAVAILABLE');
    for (const pii of ['Mona', 'mona@example.com', 'MQ1.']) expect(logged).not.toContain(pii);
  });

  it('prints the ticket without a seat map when the hall has no layout any more', async () => {
    halls.findLayouts.mockResolvedValue(new Map());
    media.printableImage.mockRejectedValue(new AppError('INTERNAL'));
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    const file = await service.ticketPdf('MQ-7K3P9Q', { kind: 'owner', customerId: 12 });

    expect(pdfTextRuns(file.body)).not.toContain('SCREEN');
    expect(pdfTextRuns(file.body)).toContain('C4, C5 (Middle)');
  });
});

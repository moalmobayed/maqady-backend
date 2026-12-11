import { renderEmailFooterText, renderSimpleHtml } from '../../messaging/simple-html';
import type { MessageTemplate } from '../../messaging/types';
import { MY_BOOKINGS_PATH, TICKET_LINK_PATH } from '../bookings.constants';
import type { BookingTicketsParams } from '../types';

const POLICY =
  "This booking can't be cancelled or refunded. If you can't make it, contact the cinema before the showtime.";

/**
 * The tickets email (PRD "Email and SMS": booking confirmed → tickets; design §7.9, §13.1). The
 * QR payload admits its holder, so it is a secret parameter: the email carries it only inside a
 * one-time link to the frontend's `/ticket?token=<payload>` page, which draws the code. Every
 * stored copy (the Message log) shows `[one-time link hidden]` there instead. The booking page
 * link is an ordinary one, shown everywhere.
 */
export const bookingTicketsTemplate: MessageTemplate<BookingTicketsParams> = {
  name: 'booking.tickets',
  channel: 'email',
  secretParams: ['qrCode'],
  render: (params, links) => {
    const ticket = links.oneTime(TICKET_LINK_PATH, params.qrCode);
    const booking = links.page(`${MY_BOOKINGS_PATH}/${params.reference}`);
    const greeting = params.customerName === null ? 'Hello,' : `Hello ${params.customerName},`;
    const confirmed = `Your booking ${params.reference} is confirmed. Here are your tickets.`;
    const details = [
      `${params.movieTitle} (${params.ageRating})`,
      `${params.startsAt}`,
      `${params.theaterName}, ${params.theaterAddress}`,
      `${params.hallName} · Seats ${params.seats}`,
      `Admits ${params.admits} · Total paid ${params.total}`,
    ];
    const entrance = `Show the ticket QR code at the entrance. It admits ${params.admits}.`;
    const manageLabel = 'Your booking, the PDF ticket and "Add to calendar"';
    const subject = `Your Maqady tickets · ${params.reference}`;
    const site = links.page('/');
    const reason =
      "You're getting this because tickets were booked on Maqady with this email address.";
    return {
      subject,
      text: [
        greeting,
        confirmed,
        details.join('\n'),
        `Your ticket QR code: ${ticket}`,
        entrance,
        `${manageLabel}: ${booking}`,
        POLICY,
        renderEmailFooterText(site, reason),
      ].join('\n\n'),
      html: renderSimpleHtml({
        title: subject,
        preheader: `${params.movieTitle} · ${params.startsAt} · ${params.theaterName} · Seats ${params.seats}`,
        eyebrow: 'E-ticket',
        heading: `Your tickets for ${params.movieTitle}`,
        paragraphs: [greeting, confirmed],
        details: [
          { label: 'Movie', value: `${params.movieTitle} (${params.ageRating})` },
          { label: 'When', value: params.startsAt },
          { label: 'Cinema', value: `${params.theaterName}, ${params.theaterAddress}` },
          { label: 'Hall', value: params.hallName },
          { label: 'Seats', value: params.seats },
          { label: 'Admits', value: String(params.admits) },
          { label: 'Total paid', value: params.total },
          { label: 'Booking', value: params.reference, mono: true },
        ],
        action: { label: 'Show ticket QR code', url: ticket },
        notes: [entrance, POLICY],
        moreLink: { label: manageLabel, url: booking },
        siteUrl: site,
        reason,
      }),
    };
  },
};

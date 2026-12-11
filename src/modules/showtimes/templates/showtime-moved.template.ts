import { renderEmailFooterText, renderSimpleHtml } from '../../messaging/simple-html';
import type { MessageTemplate } from '../../messaging/types';
import type { ShowtimeMovedParams } from '../types';

/**
 * The "showtime moved" email to a ticket holder (PRD "Notifications": showtime moved → new time,
 * every ticket holder). Times are Cairo wall clock (`formatCairoDisplay`); nothing in it is
 * secret, so the stored copy is the sent one.
 */
export const showtimeMovedTemplate: MessageTemplate<ShowtimeMovedParams> = {
  name: 'showtime.moved',
  channel: 'email',
  secretParams: [],
  render: (
    { bookingReference, movieTitle, theaterName, hallName, previousStartsAt, startsAt },
    links,
  ) => {
    const booking = links.page(`/bookings/${encodeURIComponent(bookingReference)}`);
    const moved = `The showtime of ${movieTitle} you have tickets for at ${theaterName}, ${hallName}, has moved.`;
    const times = `New time: ${startsAt} (was ${previousStartsAt}).`;
    const tickets = `Your booking ${bookingReference} and its seats stay the same, and your tickets are valid for the new time.`;
    const contact = 'If the new time does not suit you, contact the cinema before the showtime.';
    const subject = `New time for ${movieTitle}: ${startsAt}`;
    const site = links.page('/');
    const reason =
      "You're getting this because you have a booking on Maqady with this email address.";
    return {
      subject,
      text: [
        moved,
        times,
        tickets,
        contact,
        `Your booking: ${booking}`,
        renderEmailFooterText(site, reason),
      ].join('\n\n'),
      html: renderSimpleHtml({
        title: subject,
        preheader: times,
        eyebrow: 'New time',
        heading: `${movieTitle} has a new time`,
        paragraphs: [moved],
        details: [
          { label: 'New time', value: startsAt },
          { label: 'Was', value: previousStartsAt },
          { label: 'Cinema', value: `${theaterName}, ${hallName}` },
          { label: 'Booking', value: bookingReference, mono: true },
        ],
        action: { label: 'View booking', url: booking },
        notes: [tickets, contact],
        siteUrl: site,
        reason,
      }),
    };
  },
};

import { bookingRefundedTemplate } from '../../../../src/modules/bookings/templates/booking-refunded.template';
import { bookingTicketsTemplate } from '../../../../src/modules/bookings/templates/booking-tickets.template';
import { showtimeCancelledTemplate } from '../../../../src/modules/bookings/templates/showtime-cancelled.template';
import { customerPasswordResetTemplate } from '../../../../src/modules/customers/templates/customer-password-reset.template';
import { customerVerifyEmailTemplate } from '../../../../src/modules/customers/templates/customer-verify-email.template';
import { deliveryLinks, storageLinks } from '../../../../src/modules/messaging/links';
import { REDACTED_LINK } from '../../../../src/modules/messaging/messaging.constants';
import { escapeHtml } from '../../../../src/modules/messaging/simple-html';
import type { JsonValue, MessageTemplate } from '../../../../src/modules/messaging/types';
import { showtimeMovedTemplate } from '../../../../src/modules/showtimes/templates/showtime-moved.template';
import { staffInviteTemplate } from '../../../../src/modules/staff/templates/staff-invite.template';
import { staffPasswordResetTemplate } from '../../../../src/modules/staff/templates/staff-password-reset.template';

const BASE = 'https://maqady.vercel.app';
const TOKEN = 'Vq3b8kP0xYz1nR5tL9wE2cU7mA4sD6fG8hJ0kL2qW3e';
const BOOKING = {
  reference: 'MQ-7K3P9Q',
  customerName: 'Mona Adel',
  movieTitle: 'The Nile Light',
  theaterName: 'Zamalek',
  startsAt: 'Fri 16 Oct 2026, 19:30',
};

/** Each email template, with realistic parameters and the one-time link it sends, if any. */
const EMAILS: readonly [
  MessageTemplate<Record<string, JsonValue>>,
  Record<string, JsonValue>,
  string | null,
][] = [
  [
    customerVerifyEmailTemplate,
    { fullName: 'Layla Hassan', token: TOKEN },
    `/verify-email?token=${TOKEN}`,
  ],
  [
    customerPasswordResetTemplate,
    { fullName: 'Layla Hassan', token: TOKEN },
    `/reset-password?token=${TOKEN}`,
  ],
  [
    staffInviteTemplate,
    { fullName: 'Omar Said', role: 'box_office', token: TOKEN },
    `/admin/set-password?token=${TOKEN}`,
  ],
  [
    staffPasswordResetTemplate,
    { fullName: 'Omar Said', token: TOKEN },
    `/admin/set-password?token=${TOKEN}`,
  ],
  [
    bookingTicketsTemplate,
    {
      ...BOOKING,
      ageRating: '12+',
      theaterAddress: '26th of July St, Zamalek, Cairo',
      hallName: 'Hall 1',
      seats: 'F7, F8',
      admits: 2,
      total: 'EGP 380',
      qrCode: TOKEN,
    },
    `/ticket?token=${TOKEN}`,
  ],
  [
    bookingRefundedTemplate,
    { ...BOOKING, amount: 'EGP 380', onlineAmount: 'EGP 380', counterAmount: null },
    null,
  ],
  [
    showtimeCancelledTemplate,
    {
      ...BOOKING,
      hallName: 'Hall 3',
      amount: 'EGP 380',
      onlineAmount: null,
      counterAmount: 'EGP 380',
    },
    null,
  ],
  [
    showtimeMovedTemplate,
    {
      bookingReference: 'MQ-7K3P9Q',
      movieTitle: 'The Nile Light',
      theaterName: 'Zamalek',
      hallName: 'Hall 3',
      previousStartsAt: 'Fri 16 Oct 2026, 19:30',
      startsAt: 'Fri 16 Oct 2026, 21:00',
    },
    null,
  ],
] as unknown as readonly [
  MessageTemplate<Record<string, JsonValue>>,
  Record<string, JsonValue>,
  string | null,
][];

function anchors(html: string): { href: string; text: string }[] {
  return [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((match) => ({
    href: match[1]!,
    text: match[2]!.replace(/<[^>]+>/g, '').trim(),
  }));
}

describe.each(EMAILS)('the branded %s email', (template, params, oneTimePath) => {
  const sent = template.render(params, deliveryLinks(BASE));
  const html = sent.html!;

  it('has the wordmark, a title, and a hidden preheader before the content', () => {
    expect(html).toContain('<html lang="en"');
    expect(html).toContain(`<title>${escapeHtml(sent.subject!)}</title>`);
    expect(html).toMatch(/MAQADY<span[^>]*>\.<\/span>/);
    expect(html).toMatch(/<div style="display:none;[^"]*">[^<&]{20,}/);
  });

  it('signs off with the site host and why it was sent, in the HTML and the text', () => {
    expect(html).toContain('Maqady · maqady.vercel.app');
    expect(sent.text).toMatch(/\n\n—\nMaqady · maqady\.vercel\.app\nYou're getting this [^\n]+\.$/);
    const reason = sent.text.split('\n').at(-1)!;
    expect(html).toContain(escapeHtml(reason));
  });

  it('links its button to the real URL and writes out that same URL', () => {
    const links = anchors(html);
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const link of links) expect(link.href.startsWith(`${BASE}/`)).toBe(true);
    for (const link of links.filter(({ text }) => /^https?:/.test(text))) {
      expect(link.text).toBe(link.href);
    }
    if (oneTimePath !== null) {
      expect(links.slice(0, 2).map(({ href }) => href)).toEqual([
        escapeHtml(`${BASE}${oneTimePath}`),
        escapeHtml(`${BASE}${oneTimePath}`),
      ]);
    }
  });

  if (oneTimePath !== null) {
    it('keeps nothing clickable for the one-time link in the stored copy', () => {
      const stored = template.render(params, storageLinks(BASE)).html!;
      expect(stored).toContain(escapeHtml(REDACTED_LINK));
      expect(stored).not.toContain(TOKEN);
      expect(stored).not.toContain('token=');
      for (const link of anchors(stored)) expect(link.href).not.toContain('token');
    });
  }
});

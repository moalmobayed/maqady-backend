import { REDACTED_LINK } from '../../../../src/modules/messaging/messaging.constants';
import {
  escapeHtml,
  renderEmailFooterText,
  renderSimpleHtml,
} from '../../../../src/modules/messaging/simple-html';
import type { SimpleHtmlContent } from '../../../../src/modules/messaging/types';

const LINK = 'https://maqady.example/reset-password?token=abc&x=1';

const CONTENT: SimpleHtmlContent = {
  title: 'Reset your <Maqady> password',
  preheader: 'Use this link within 1 hour & set a new password.',
  eyebrow: 'Password reset',
  heading: 'Hi <b>Omar</b>',
  paragraphs: ['Seats A1 & A2', '"Dune" at 21:30'],
  action: { label: 'View <tickets>', url: LINK },
  siteUrl: 'https://maqady.example/',
  reason: "You're getting this because <you> asked.",
};

/** Every `<a …>…</a>` in the HTML, as its href and its visible text (both still escaped). */
function anchors(html: string): { href: string; text: string }[] {
  return [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((match) => ({
    href: match[1]!,
    text: match[2]!.replace(/<[^>]+>/g, '').trim(),
  }));
}

describe('escapeHtml', () => {
  it('escapes the five HTML-significant characters', () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;',
    );
  });
});

describe('renderSimpleHtml', () => {
  it('escapes the title, preheader, heading, every paragraph, the action and the footer', () => {
    const html = renderSimpleHtml(CONTENT);
    expect(html).toContain('<title>Reset your &lt;Maqady&gt; password</title>');
    expect(html).toContain('Use this link within 1 hour &amp; set a new password.');
    expect(html).toContain('Hi &lt;b&gt;Omar&lt;/b&gt;');
    expect(html).toContain('Seats A1 &amp; A2');
    expect(html).toContain('&quot;Dune&quot; at 21:30');
    expect(html).toContain('View &lt;tickets&gt;');
    expect(html).toContain('You&#39;re getting this because &lt;you&gt; asked.');
    expect(html).not.toContain('<b>');
    expect(html).not.toContain('<you>');
  });

  it('is a complete English document that supports light and dark colour schemes', () => {
    const html = renderSimpleHtml(CONTENT);
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="en"');
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toContain('<meta name="color-scheme" content="light dark">');
    expect(html).toContain('<meta name="supported-color-schemes" content="light dark">');
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
    expect(html.trimEnd().endsWith('</html>')).toBe(true);
  });

  it('puts the MAQADY wordmark, with its orange dot, in a dark header', () => {
    const html = renderSimpleHtml(CONTENT);
    expect(html).toMatch(
      /background-color:#0b0a09[^>]*>[\s\S]*MAQADY<span[^>]*color:#f2601e[^>]*>\.<\/span>/i,
    );
    expect(html).toContain("'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif");
  });

  it('starts the body with a hidden preheader', () => {
    const html = renderSimpleHtml(CONTENT);
    const body = html.slice(html.indexOf('<body'));
    const preheader = body.indexOf('Use this link within 1 hour');
    expect(preheader).toBeGreaterThan(-1);
    expect(preheader).toBeLessThan(body.indexOf('MAQADY'));
    expect(body).toMatch(/<div[^>]*display:none[^>]*>Use this link within 1 hour/);
  });

  it('draws the action as an orange table button, with the same URL written out under it', () => {
    const html = renderSimpleHtml(CONTENT);
    const escaped = escapeHtml(LINK);
    const links = anchors(html);
    expect(links).toEqual([
      { href: escaped, text: 'View &lt;tickets&gt;' },
      { href: escaped, text: escaped },
    ]);
    expect(html).toMatch(/<td[^>]*bgcolor="#f2601e"[^>]*>\s*<a href=/i);
  });

  it('shows every written-out URL exactly as its link goes', () => {
    const html = renderSimpleHtml({
      ...CONTENT,
      moreLink: { label: 'Your booking', url: 'https://maqady.example/my-bookings/MQ-1' },
    });
    for (const link of anchors(html).filter(({ text }) => /^https?:/.test(text))) {
      expect(link.text).toBe(link.href);
    }
    expect(html).toContain('Your booking: <a href="https://maqady.example/my-bookings/MQ-1"');
  });

  it('writes a redacted action as plain text, with nothing to click', () => {
    const html = renderSimpleHtml({
      ...CONTENT,
      action: { label: 'Set password', url: REDACTED_LINK },
    });
    expect(html).toContain(`Set password: ${escapeHtml(REDACTED_LINK)}`);
    expect(html).not.toContain('href=');
    expect(html).not.toContain('<a ');
  });

  it('writes a redacted extra link as plain text too', () => {
    const html = renderSimpleHtml({
      ...CONTENT,
      action: undefined,
      moreLink: { label: 'Your ticket', url: REDACTED_LINK },
    });
    expect(html).toContain(`Your ticket: ${escapeHtml(REDACTED_LINK)}`);
    expect(html).not.toContain('href=');
  });

  it('renders without an action', () => {
    const html = renderSimpleHtml({ ...CONTENT, action: undefined });
    expect(html).not.toContain('<a ');
  });

  it('lists detail rows as escaped label and value pairs, a reference in the mono face', () => {
    const html = renderSimpleHtml({
      ...CONTENT,
      details: [
        { label: 'Seats', value: 'F7 & F8' },
        { label: 'Booking <ref>', value: 'MQ-7K3P9Q', mono: true },
      ],
    });
    expect(html).toContain('F7 &amp; F8');
    expect(html).toContain('Booking &lt;ref&gt;');
    expect(html).toMatch(/JetBrains Mono[^>]*>MQ-7K3P9Q</);
    expect(html.indexOf('F7 &amp; F8')).toBeLessThan(html.indexOf('View &lt;tickets&gt;'));
  });

  it('puts notes after the button', () => {
    const html = renderSimpleHtml({ ...CONTENT, notes: ['Show the QR code at the door.'] });
    expect(html.indexOf('Show the QR code at the door.')).toBeGreaterThan(
      html.indexOf('View &lt;tickets&gt;'),
    );
  });

  it('signs off with the site host from the link builder and why the email was sent', () => {
    const html = renderSimpleHtml({ ...CONTENT, siteUrl: 'https://maqady.vercel.app/' });
    expect(html).toContain('Maqady · maqady.vercel.app');
  });
});

describe('renderEmailFooterText', () => {
  it('ends the plain-text body with the site host and the reason', () => {
    expect(renderEmailFooterText('https://maqady.vercel.app/', 'Because you asked.')).toBe(
      '—\nMaqady · maqady.vercel.app\nBecause you asked.',
    );
  });
});

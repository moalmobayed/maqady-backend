import { REDACTED_LINK } from './messaging.constants';
import type { EmailDetail, EmailLink, SimpleHtmlContent } from './types';

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escapes text for HTML content and double- or single-quoted attributes. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

// The brand, as on the site (maqady-frontend globals.css) and the PDF ticket (ticket-pdf.ts).
const INK = '#0b0a09';
const ORANGE = '#f2601e';
const ON_ORANGE = '#0d0b0a';
const PAGE = '#f4f1ec';
const CARD = '#ffffff';
const TEXT = '#1c1917';
const SOFT_TEXT = '#44403c';
const MUTED = '#78716c';
const HAIRLINE = '#e7e5e4';
const BOX = '#faf9f7';

// Web fonts where the client loads them, safe system faces everywhere else.
const DISPLAY = "'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif";
const BODY = "'Instrument Sans', Arial, Helvetica, sans-serif";
const MONO = "'JetBrains Mono', 'Courier New', monospace";

const FONTS_CSS =
  "@import url('https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800&family=Instrument+Sans:wght@400;600;700&family=JetBrains+Mono:wght@500;600&display=swap');";

/**
 * Enhancements for the clients that read a style sheet: narrower padding on phones, and the
 * site's dark surfaces where the client asks for dark mode (Apple Mail). Everything is inline as
 * well, so the email looks right without it.
 */
const HEAD_CSS = [
  FONTS_CSS,
  'body{margin:0;padding:0;-webkit-text-size-adjust:100%;}',
  '@media (max-width:620px){',
  '.mq-pad{padding-left:24px !important;padding-right:24px !important;}',
  '.mq-h1{font-size:30px !important;}',
  '.mq-label{width:96px !important;}',
  '}',
  '@media (prefers-color-scheme:dark){',
  '.mq-page{background-color:#111214 !important;}',
  '.mq-card{background-color:#191a1d !important;}',
  '.mq-text{color:#f5f5f4 !important;}',
  '.mq-muted{color:#a1a1aa !important;}',
  '.mq-box{background-color:#202226 !important;border-left-color:#34363b !important;border-right-color:#34363b !important;border-bottom-color:#34363b !important;}',
  '.mq-link{color:#f5f5f4 !important;}',
  '.mq-muted-link{color:#a1a1aa !important;}',
  '.mq-rule{border-color:#34363b !important;}',
  '}',
].join('');

/** Keeps the body text out of the inbox preview after the preheader. */
const PREHEADER_FILLER = '&#847;&zwnj;&nbsp;'.repeat(30);

/**
 * The Maqady email every template uses (design §13.1): a dark header with the wordmark, a light
 * card with the heading, paragraphs, detail rows and an orange button with its URL written out
 * under it, then a footer saying where it came from and why. Table layout and inline styles,
 * because mail clients drop style sheets and ignore modern layout. Every value is escaped. A
 * redacted link (a stored copy of a one-time link) is written as text, so the stored HTML has
 * nothing to click.
 */
export function renderSimpleHtml(content: SimpleHtmlContent): string {
  const card = [
    heading(content.heading),
    ...content.paragraphs.map((text) => paragraph(text)),
    content.details && content.details.length > 0 ? details(content.details) : '',
    content.action ? action(content.action) : '',
    ...(content.notes ?? []).map((text) => paragraph(text, true)),
    content.moreLink ? moreLink(content.moreLink) : '',
  ].join('');
  return [
    '<!doctype html>',
    '<html lang="en" xmlns="http://www.w3.org/1999/xhtml">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta http-equiv="X-UA-Compatible" content="IE=edge">',
    '<meta name="color-scheme" content="light dark">',
    '<meta name="supported-color-schemes" content="light dark">',
    `<title>${escapeHtml(content.title)}</title>`,
    `<style>${HEAD_CSS}</style>`,
    '</head>',
    `<body class="mq-page" style="margin:0;padding:0;background-color:${PAGE};">`,
    preheader(content.preheader),
    `<table role="presentation" class="mq-page" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${PAGE};">`,
    '<tr><td align="center" style="padding:24px 12px;">',
    '<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">',
    header(content.eyebrow),
    `<tr><td class="mq-card mq-pad" style="background-color:${CARD};padding:36px 40px 40px;">${card}</td></tr>`,
    footer(content.siteUrl, content.reason),
    '</table>',
    '<!--[if mso]></td></tr></table><![endif]-->',
    '</td></tr>',
    '</table>',
    '</body>',
    '</html>',
  ].join('\n');
}

/** The end of every plain-text body: where the email came from and why it was sent. */
export function renderEmailFooterText(siteUrl: string, reason: string): string {
  return `—\nMaqady · ${siteHost(siteUrl)}\n${reason}`;
}

function siteHost(siteUrl: string): string {
  return new URL(siteUrl).host;
}

function preheader(text: string): string {
  return (
    `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:${PAGE};">` +
    `${escapeHtml(text)}${PREHEADER_FILLER}</div>`
  );
}

/** The dark band with the wordmark and its orange dot, then the orange rule (as the PDF). */
function header(label: string | undefined): string {
  const wordmark =
    `<span style="font-family:${DISPLAY};font-size:30px;font-weight:800;line-height:1;letter-spacing:3px;color:#ffffff;text-transform:uppercase;">` +
    `MAQADY<span style="color:${ORANGE};">.</span></span>`;
  // The eyebrow sits at the right of the band, as `E-TICKET` does on the PDF.
  const right = label
    ? `<td align="right" valign="middle" style="font-family:${MONO};font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${ORANGE};">${escapeHtml(label)}</td>`
    : '';
  return [
    `<tr><td class="mq-pad" style="background-color:${INK};padding:22px 40px;" bgcolor="${INK}">`,
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>',
    `<td align="left" valign="middle" style="background-color:${INK};">${wordmark}</td>`,
    right,
    '</tr></table>',
    '</td></tr>',
    `<tr><td height="3" style="height:3px;font-size:0;line-height:0;background-color:${ORANGE};" bgcolor="${ORANGE}">&nbsp;</td></tr>`,
  ].join('');
}

function heading(text: string): string {
  return `<h1 class="mq-text mq-h1" style="margin:0 0 20px;font-family:${DISPLAY};font-size:36px;font-weight:800;line-height:1.05;letter-spacing:0.5px;text-transform:uppercase;color:${INK};">${escapeHtml(text)}</h1>`;
}

function paragraph(text: string, small = false): string {
  const style = small
    ? `margin:0 0 14px;font-family:${BODY};font-size:14px;line-height:1.6;color:${SOFT_TEXT};`
    : `margin:0 0 16px;font-family:${BODY};font-size:16px;line-height:1.6;color:${TEXT};`;
  return `<p class="${small ? 'mq-muted' : 'mq-text'}" style="${style}">${escapeHtml(text)}</p>`;
}

/** The ticket-like box of label and value rows, labels in uppercase mono as on the site. */
function details(rows: readonly EmailDetail[]): string {
  const body = rows
    .map((row, index) => {
      const rule = index === 0 ? '' : `border-top:1px solid ${HAIRLINE};`;
      const face = row.mono
        ? `font-family:${MONO};font-size:14px;font-weight:600;letter-spacing:0.5px;`
        : `font-family:${BODY};font-size:15px;font-weight:600;`;
      return (
        '<tr>' +
        `<td class="mq-muted mq-rule mq-label" valign="top" width="120" style="width:120px;padding:12px 12px 12px 16px;${rule}font-family:${MONO};font-size:11px;font-weight:600;line-height:20px;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};">${escapeHtml(row.label)}</td>` +
        `<td class="mq-text mq-rule" valign="top" style="padding:12px 16px 12px 0;${rule}${face}line-height:20px;color:${TEXT};">${escapeHtml(row.value)}</td>` +
        '</tr>'
      );
    })
    .join('');
  return (
    `<table role="presentation" class="mq-box" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;border:1px solid ${HAIRLINE};border-top:3px solid ${ORANGE};background-color:${BOX};" bgcolor="${BOX}">` +
    `${body}</table>`
  );
}

/** A bulletproof table button, then the same URL written out for clients that block buttons. */
function action(link: EmailLink): string {
  if (link.url === REDACTED_LINK) return redacted(link.label);
  const href = escapeHtml(link.url);
  return [
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 14px;"><tr>',
    `<td align="center" bgcolor="${ORANGE}" style="background-color:${ORANGE};">`,
    `<a href="${href}" target="_blank" style="display:inline-block;padding:16px 30px;border:1px solid ${ORANGE};font-family:${BODY};font-size:15px;font-weight:700;line-height:1;letter-spacing:1.5px;text-transform:uppercase;text-decoration:none;color:${ON_ORANGE};">${escapeHtml(link.label)}</a>`,
    '</td></tr></table>',
    `<p class="mq-muted" style="margin:0 0 24px;font-family:${BODY};font-size:12px;line-height:1.5;color:${MUTED};word-break:break-all;">`,
    `<a href="${href}" target="_blank" class="mq-muted-link" style="color:${MUTED};text-decoration:underline;">${href}</a></p>`,
  ].join('');
}

/** `label: <url>`, the URL written out as its own link text. */
function moreLink(link: EmailLink): string {
  if (link.url === REDACTED_LINK) return redacted(link.label);
  const href = escapeHtml(link.url);
  return (
    `<p class="mq-muted" style="margin:0 0 14px;font-family:${BODY};font-size:14px;line-height:1.6;color:${SOFT_TEXT};word-break:break-word;">` +
    `${escapeHtml(link.label)}: <a href="${href}" target="_blank" class="mq-link" style="color:${TEXT};text-decoration:underline;">${href}</a></p>`
  );
}

function redacted(label: string): string {
  return `<p class="mq-text" style="margin:0 0 16px;font-family:${BODY};font-size:16px;line-height:1.6;color:${TEXT};">${escapeHtml(label)}: ${escapeHtml(REDACTED_LINK)}</p>`;
}

/** Where the email came from and why it was sent, under the card. */
function footer(siteUrl: string, reason: string): string {
  return [
    `<tr><td class="mq-pad" style="padding:20px 40px 8px;font-family:${MONO};font-size:12px;line-height:1.6;color:${MUTED};">`,
    `<span class="mq-muted" style="font-weight:600;letter-spacing:1px;color:${MUTED};">Maqady · ${escapeHtml(siteHost(siteUrl))}</span>`,
    '</td></tr>',
    `<tr><td class="mq-pad mq-muted" style="padding:0 40px 24px;font-family:${BODY};font-size:12px;line-height:1.6;color:${MUTED};">${escapeHtml(reason)}</td></tr>`,
  ].join('');
}

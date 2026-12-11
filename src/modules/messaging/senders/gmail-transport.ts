import { createTransport } from 'nodemailer';
import { GMAIL_SMTP_HOST, GMAIL_SMTP_PORT, GMAIL_TIMEOUT_MS } from '../messaging.constants';
import type { GmailAccount, MailTransport } from '../types';

/**
 * A nodemailer SMTP transport for Gmail: implicit TLS on 465, an app password, one connection per
 * email (no pool, so nothing is left open on a sleeping serverless host), and nodemailer's own
 * logging off, since it would print recipients.
 */
export function createGmailTransport(account: GmailAccount): MailTransport {
  return createTransport({
    host: GMAIL_SMTP_HOST,
    port: GMAIL_SMTP_PORT,
    secure: true,
    auth: { user: account.user, pass: account.appPassword },
    connectionTimeout: GMAIL_TIMEOUT_MS,
    greetingTimeout: GMAIL_TIMEOUT_MS,
    socketTimeout: GMAIL_TIMEOUT_MS,
    logger: false,
    debug: false,
  });
}

import { TestClock } from '../../../../support/clock';
import { GmailEmailSender } from '../../../../../src/modules/messaging/senders/gmail-email.sender';
import { outcomeOfSmtpError } from '../../../../../src/modules/messaging/senders/gmail-response';
import type {
  MailTransport,
  OutgoingEmail,
  OutgoingMail,
} from '../../../../../src/modules/messaging/types';

const FROM = 'Maqady <maqady.tickets@gmail.com>';
const NOW = new Date('2026-10-20T14:00:00Z');

const EMAIL: OutgoingEmail = {
  messageId: 4217,
  to: 'hana@example.com',
  subject: 'Your tickets',
  text: 'See you at 21:30.',
  html: '<p>See you at 21:30.</p>',
};

/** An error shaped like the ones nodemailer rejects with. */
function smtpError(fields: { code?: string; responseCode?: number; response?: string }): Error {
  return Object.assign(new Error('SMTP failure that may echo hana@example.com'), fields);
}

describe('GmailEmailSender', () => {
  let sendMail: jest.Mock<Promise<{ messageId?: string; rejected?: unknown[] }>, [OutgoingMail]>;
  let sender: GmailEmailSender;

  beforeEach(() => {
    sendMail = jest.fn();
    const transport: MailTransport = { sendMail };
    sender = new GmailEmailSender({ from: FROM }, transport, new TestClock(NOW));
  });

  it('sends the email from the configured sender and reports the SMTP message id', async () => {
    sendMail.mockResolvedValue({ messageId: '<abc-123@gmail.com>', rejected: [] });

    await expect(sender.send(EMAIL)).resolves.toEqual({
      kind: 'sent',
      providerMessageId: '<abc-123@gmail.com>',
    });
    expect(sendMail).toHaveBeenCalledWith({
      from: FROM,
      to: 'hana@example.com',
      subject: 'Your tickets',
      text: 'See you at 21:30.',
      html: '<p>See you at 21:30.</p>',
    });
  });

  it('retries when Gmail answers without a message id', async () => {
    sendMail.mockResolvedValue({ rejected: [] });
    await expect(sender.send(EMAIL)).resolves.toEqual({
      kind: 'retry',
      errorCode: 'invalid_response',
    });
  });

  it('rejects when Gmail refuses the recipient', async () => {
    sendMail.mockResolvedValue({ messageId: '<abc@gmail.com>', rejected: ['hana@example.com'] });
    await expect(sender.send(EMAIL)).resolves.toEqual({
      kind: 'rejected',
      errorCode: 'smtp_recipient_rejected',
    });
  });

  it('maps a thrown SMTP error to an outcome instead of throwing', async () => {
    sendMail.mockRejectedValue(smtpError({ code: 'ETIMEDOUT' }));
    await expect(sender.send(EMAIL)).resolves.toEqual({ kind: 'retry', errorCode: 'timeout' });
  });
});

describe('outcomeOfSmtpError', () => {
  it('retries a wrong app password, so fixing it later flushes the queue', () => {
    expect(outcomeOfSmtpError(smtpError({ code: 'EAUTH', responseCode: 535 }), NOW)).toEqual({
      kind: 'retry',
      errorCode: 'smtp_auth',
    });
  });

  it('waits for the next UTC day when the Gmail daily sending limit is reached', () => {
    const error = smtpError({
      code: 'EMESSAGE',
      responseCode: 550,
      response: '550 5.4.5 Daily user sending limit exceeded.',
    });
    expect(outcomeOfSmtpError(error, NOW)).toEqual({
      kind: 'throttled',
      errorCode: 'smtp_daily_limit',
      retryAt: new Date('2026-10-21T00:00:00Z'),
    });
  });

  it('retries a temporary 4xx refusal', () => {
    expect(
      outcomeOfSmtpError(
        smtpError({ responseCode: 421, response: '421 4.7.0 Try again later' }),
        NOW,
      ),
    ).toEqual({ kind: 'retry', errorCode: 'smtp_421' });
  });

  it('rejects a permanent 5xx refusal', () => {
    expect(
      outcomeOfSmtpError(smtpError({ responseCode: 553, response: '553 5.1.2 Bad address' }), NOW),
    ).toEqual({ kind: 'rejected', errorCode: 'smtp_553' });
  });

  it('rejects an envelope the server never saw', () => {
    expect(outcomeOfSmtpError(smtpError({ code: 'EENVELOPE' }), NOW)).toEqual({
      kind: 'rejected',
      errorCode: 'smtp_envelope',
    });
  });

  it('retries a connection problem as a network error', () => {
    for (const code of ['ECONNECTION', 'ESOCKET', 'EDNS', undefined]) {
      expect(outcomeOfSmtpError(smtpError({ code }), NOW)).toEqual({
        kind: 'retry',
        errorCode: 'network_error',
      });
    }
    expect(outcomeOfSmtpError('not an error', NOW)).toEqual({
      kind: 'retry',
      errorCode: 'network_error',
    });
  });
});

import { Logger } from '@nestjs/common';
import type { Clock } from '../../../common/time/clock';
import type { GmailSenderOptions, MailTransport, OutgoingEmail, SendOutcome } from '../types';
import { EmailSender } from './email-sender';
import { outcomeOfSmtpError, outcomeOfSmtpInfo } from './gmail-response';

/**
 * `EMAIL_DRIVER=gmail`: sends through a Gmail account over SMTP with an app password (ADR 0004,
 * Gmail amendment). Used while there is no domain to verify with Resend.
 *
 * - SMTP has no idempotency key, so a crash between Gmail accepting an email and the outbox
 *   recording it can send that email twice. Resend does not have this gap.
 * - It never throws for a delivery problem, and logs only the message id and error code.
 */
export class GmailEmailSender extends EmailSender {
  private readonly logger = new Logger(GmailEmailSender.name);

  constructor(
    private readonly options: GmailSenderOptions,
    private readonly transport: MailTransport,
    private readonly clock: Clock,
  ) {
    super();
  }

  async send(email: OutgoingEmail): Promise<SendOutcome> {
    let outcome: SendOutcome;
    try {
      const info = await this.transport.sendMail({
        from: this.options.from,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
      });
      outcome = outcomeOfSmtpInfo(info);
    } catch (error) {
      outcome = outcomeOfSmtpError(error, this.clock.now());
    }
    if (outcome.kind !== 'sent') {
      this.logger.debug(
        { messageId: email.messageId, errorCode: outcome.errorCode },
        'Gmail refused an email',
      );
    }
    return outcome;
  }
}

import { startOfNextUtcDay } from '../../../common/time/time';
import {
  GMAIL_DAILY_LIMIT_PATTERN,
  OUTBOX_ERROR_CODES,
  SMTP_AUTH_RESPONSE_CODES,
} from '../messaging.constants';
import type { MailTransportInfo, SendOutcome, SmtpErrorFields } from '../types';

/**
 * How an SMTP failure becomes a `SendOutcome` (ADR 0004, Gmail amendment). Only the reply code is
 * kept: the reply text and the error message can echo the recipient.
 */
export function outcomeOfSmtpError(error: unknown, now: Date): SendOutcome {
  const fields: SmtpErrorFields = typeof error === 'object' && error !== null ? error : {};
  const code = typeof fields.code === 'string' ? fields.code : undefined;
  const responseCode =
    typeof fields.responseCode === 'number' && Number.isInteger(fields.responseCode)
      ? fields.responseCode
      : undefined;
  const response = typeof fields.response === 'string' ? fields.response : '';

  if (
    code === 'EAUTH' ||
    (responseCode !== undefined && SMTP_AUTH_RESPONSE_CODES.has(responseCode))
  ) {
    // A wrong app password: retried, so fixing it later flushes the queue.
    return { kind: 'retry', errorCode: 'smtp_auth' };
  }
  if (responseCode !== undefined && responseCode >= 400 && responseCode < 600) {
    if (GMAIL_DAILY_LIMIT_PATTERN.test(response)) {
      return { kind: 'throttled', errorCode: 'smtp_daily_limit', retryAt: startOfNextUtcDay(now) };
    }
    const errorCode = `smtp_${responseCode}`;
    return responseCode < 500 ? { kind: 'retry', errorCode } : { kind: 'rejected', errorCode };
  }
  if (code === 'EENVELOPE') return { kind: 'rejected', errorCode: 'smtp_envelope' };
  if (code === 'ETIMEDOUT') return { kind: 'retry', errorCode: OUTBOX_ERROR_CODES.timeout };
  return { kind: 'retry', errorCode: OUTBOX_ERROR_CODES.networkError };
}

/** An accepted send: sent with Gmail's message id, unless the recipient was refused. */
export function outcomeOfSmtpInfo(info: MailTransportInfo): SendOutcome {
  if (info.rejected !== undefined && info.rejected.length > 0) {
    return { kind: 'rejected', errorCode: 'smtp_recipient_rejected' };
  }
  const id = info.messageId;
  return typeof id === 'string' && id !== '' && id.length <= 128
    ? { kind: 'sent', providerMessageId: id }
    : { kind: 'retry', errorCode: OUTBOX_ERROR_CODES.invalidResponse };
}

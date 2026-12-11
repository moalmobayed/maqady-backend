import { renderEmailFooterText, renderSimpleHtml } from '../../messaging/simple-html';
import type { MessageTemplate } from '../../messaging/types';
import { RESET_PASSWORD_PATH } from '../customers.constants';
import type { CustomerPasswordResetParams } from '../types';

/**
 * PRD "Email and SMS": "Forgot password, or admin sends a reset → Reset link". The link opens
 * `/reset-password?token=` and works once, for 1 hour (design §10.5). Stored copies show the link
 * redacted (§13.1).
 */
export const customerPasswordResetTemplate: MessageTemplate<CustomerPasswordResetParams> = {
  name: 'customer.password_reset',
  channel: 'email',
  secretParams: ['token'],
  render: ({ fullName, token }, links) => {
    const link = links.oneTime(RESET_PASSWORD_PATH, token);
    const intro = 'We received a request to reset your Maqady password.';
    const validity = 'This link works once, for 1 hour.';
    const ignore = "If you didn't ask for this, ignore this email; your password stays the same.";
    const subject = 'Reset your Maqady password';
    const site = links.page('/');
    const reason =
      "You're getting this because a password reset was requested for your Maqady account.";
    return {
      subject,
      text: [
        `Hello ${fullName},`,
        `${intro} ${validity}`,
        `Set a new password: ${link}`,
        ignore,
        renderEmailFooterText(site, reason),
      ].join('\n\n'),
      html: renderSimpleHtml({
        title: subject,
        preheader: `Set a new password for your Maqady account. ${validity}`,
        eyebrow: 'Password reset',
        heading: `Hello ${fullName}`,
        paragraphs: [`${intro} ${validity}`],
        action: { label: 'Set a new password', url: link },
        notes: [ignore],
        siteUrl: site,
        reason,
      }),
    };
  },
};

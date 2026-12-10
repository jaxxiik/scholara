import { config } from '../config';
import { logger } from '../logger';
export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  idempotencyKey: string;
  unsubscribeUrl?: string;
}
export interface EmailProvider {
  readonly mode: 'dry-run' | 'resend' | 'off';
  send(message: EmailMessage): Promise<{ id: string }>;
}
export function resolveEmailMode(
  settings: Pick<
    typeof config,
    'EMAIL_DELIVERY' | 'RESEND_API_KEY' | 'EMAIL_FROM' | 'NODE_ENV'
  >,
): EmailProvider['mode'] {
  if (settings.EMAIL_DELIVERY !== 'auto') return settings.EMAIL_DELIVERY;
  return settings.RESEND_API_KEY && settings.EMAIL_FROM
    ? 'resend'
    : settings.NODE_ENV === 'production'
      ? 'off'
      : 'dry-run';
}
let nextResendAt = 0;
export function createEmailProvider(
  mode: EmailProvider['mode'] = resolveEmailMode(config),
): EmailProvider {
  return {
    mode,
    async send(message) {
      if (mode === 'off') throw new Error('Email delivery is disabled');
      if (mode === 'dry-run') {
        // Explicitly requested local preview: never routed to a third party.
        // This opt-in mode deliberately prints recipient and body, including links.
        logger.info(
          {
            emailPreview: {
              to: message.to,
              subject: message.subject,
              html: message.html,
            },
          },
          'DRY RUN — no email sent',
        );
        return { id: 'dry-run:' + message.idempotencyKey };
      }
      const wait = Math.max(0, nextResendAt - Date.now());
      nextResendAt = Date.now() + wait + 550;
      if (wait) await new Promise<void>((resolve) => setTimeout(resolve, wait));
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + config.RESEND_API_KEY,
          'Content-Type': 'application/json',
          'Idempotency-Key': message.idempotencyKey,
        },
        body: JSON.stringify({
          from: config.EMAIL_FROM,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          ...(message.unsubscribeUrl
            ? { headers: { 'List-Unsubscribe': `<${message.unsubscribeUrl}>` } }
            : {}),
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error('Email provider rejected delivery');
      const result: unknown = await response.json();
      if (
        !result ||
        typeof result !== 'object' ||
        !('id' in result) ||
        typeof result.id !== 'string'
      )
        throw new Error('Invalid email provider response');
      return { id: result.id };
    },
  };
}
export const emailProvider = createEmailProvider();

import { createHash, randomBytes } from 'node:crypto';
import { utcDay } from '@scholara/shared';
import { newsletterRepository as repo } from '../repositories/newsletter';
import { emailProvider, type EmailProvider } from '../providers/email';
import { config } from '../config';
import { AppError } from '../errors';
import { logger } from '../logger';
import { withJobLock } from './job-lock';
const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');
export const escapeEmail = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  );
export async function subscribe(input: { name: string; email: string }) {
  if (emailProvider.mode === 'off')
    throw new AppError(
      503,
      'Subscriptions are temporarily unavailable. Please try again later.',
    );
  const token = randomBytes(32).toString('hex');
  await repo.request(
    { name: input.name, email: input.email },
    token,
    hash(token),
    randomBytes(32).toString('hex'),
  );
  await dispatchAfterPublication();
  return { accepted: true, dryRun: emailProvider.mode === 'dry-run' };
}
export async function confirmSubscription(token: string) {
  const result = await repo.confirm(hash(token));
  if (!result.count)
    throw new AppError(
      400,
      'This confirmation link has expired or was already used. Request a new subscription if needed.',
    );
  return { confirmed: true, dryRun: emailProvider.mode === 'dry-run' };
}
export async function unsubscribe(token: string) {
  await repo.unsubscribe(token);
  return { unsubscribed: true };
}
export async function dispatchNewsletter(
  provider: EmailProvider = emailProvider,
) {
  if (provider.mode === 'off')
    return { sent: 0, skipped: 0, failed: 0, mode: 'off' };
  return withJobLock('newsletter-dispatch', async () => {
    let sent = 0,
      skipped = 0,
      failed = 0;
    const began = Date.now();
    for (const candidate of await repo.pending(50)) {
      const row = await repo.current(candidate.id);
      if (!row || row.sentAt) continue;
      // Resend idempotency lasts 24h. Never automatically retry beyond that window.
      if (Date.now() - began > 45000) break;
      const sub = row.subscriber,
        item = row.scholarship;
      const valid =
        row.kind === 'CONFIRMATION'
          ? sub.status === 'PENDING' &&
            row.token &&
            hash(row.token) === sub.confirmationHash &&
            (sub.confirmationExpiresAt?.getTime() ?? 0) > Date.now()
          : sub.status === 'ACTIVE' &&
            sub.confirmedAt &&
            item?.status === 'PUBLISHED' &&
            !item.isSample &&
            (item.isRolling || !item.deadline || item.deadline >= utcDay());
      if (!valid || Date.now() - row.createdAt.getTime() > 23 * 3600000) {
        await repo.done(row.id, 'SKIPPED');
        skipped++;
        continue;
      }
      const unsubscribeUrl = new URL(
        '/newsletter/unsubscribe?token=' + sub.unsubscribeToken,
        config.WEB_URL,
      ).href;
      const name = escapeEmail(sub.name);
      const confirmation = row.kind === 'CONFIRMATION';
      const url = new URL(
        confirmation
          ? '/newsletter/confirm?token=' + row.token
          : '/scholarships/' + encodeURIComponent(item!.slug),
        config.WEB_URL,
      ).href;
      const subject =
        row.subject ??
        (confirmation
          ? 'Confirm your Scholara subscription'
          : ('New scholarship: ' + item!.title)
              .replace(/[\r\n]/g, ' ')
              .slice(0, 200));
      const html =
        row.html ??
        `<p>Hello ${name},</p>${confirmation ? '<p>Please confirm that you want a notification when a new scholarship is published. This link expires in 24 hours. If you did not request this, ignore this email.</p>' : `<h1>${escapeEmail(item!.title)}</h1><p>${escapeEmail(item!.summary)}</p><p>Check current eligibility, deadlines and costs on the official site linked from this listing.</p>`}<p><a href="${escapeEmail(url)}">${confirmation ? 'Confirm subscription' : 'View scholarship'}</a></p><p><a href="${escapeEmail(unsubscribeUrl)}">Unsubscribe</a> · <a href="${escapeEmail(new URL('/privacy', config.WEB_URL).href)}">Privacy Policy</a></p>`;
      try {
        // Freeze the first payload so retries keep Resend idempotency even after edits.
        if (!row.subject || !row.html)
          await repo.snapshot(row.id, subject, html);
        await provider.send({
          to: sub.email,
          subject,
          html,
          idempotencyKey: row.key,
          unsubscribeUrl,
        });
        await repo.done(
          row.id,
          provider.mode === 'dry-run' ? 'DRY_RUN' : 'RESEND',
        );
        sent++;
      } catch {
        await repo.failed(row.id, row.attempts);
        failed++;
      }
    }
    return { sent, skipped, failed, mode: provider.mode };
  });
}
/** Trigger an immediate bounded attempt; durable DB outbox survives failed requests. */
export async function dispatchAfterPublication() {
  try {
    await dispatchNewsletter();
  } catch (error) {
    if (!(error instanceof AppError && error.status === 409))
      logger.warn('Newsletter outbox remains queued for retry');
  }
}

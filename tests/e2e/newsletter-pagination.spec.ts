import { test, expect } from '@playwright/test';
test('homepage limits results to eight and keeps filters in numbered page links', async ({
  page,
  request,
}) => {
  const data = (await (
    await request.get('/api/v1/scholarships?limit=8')
  ).json()) as { total: number };
  await page.goto('/?limit=100');
  await expect(page.locator('.scholarship-card')).toHaveCount(
    Math.min(8, data.total),
  );
  if (data.total > 8) {
    const pages = page.getByRole('navigation', { name: 'Results pages' });
    await expect(
      pages.getByRole('link', { name: 'Page 1', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await pages.getByRole('link', { name: 'Page 2', exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.locator('.scholarship-card')).toHaveCount(
      Math.min(8, data.total - 8),
    );
    await expect(
      pages.getByRole('link', { name: 'Page 2', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
  }
});
test('campus illustration loops after the header, can pause and respects reduced motion', async ({
  page,
}) => {
  await page.goto('/');
  const art = page.locator('.campus-banner');
  await expect(art.getByRole('img')).toHaveAttribute(
    'src',
    '/illustrations/campus-walk.gif',
  );
  expect(
    await art.evaluate((el) =>
      Boolean(
        document.querySelector('header')!.compareDocumentPosition(el) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ),
  ).toBe(true);
  await art.getByRole('button', { name: 'Pause animation' }).click();
  await expect(
    art.getByRole('button', { name: 'Play animation' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(art.getByRole('img')).toHaveJSProperty(
    'currentSrc',
    new URL('/illustrations/campus-walk-still.webp', page.url()).href,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(art.getByRole('img')).toHaveJSProperty(
    'currentSrc',
    new URL('/illustrations/campus-walk-still.webp', page.url()).href,
  );
});
test('subscription invitation waits one minute, validates consent, uses dry-run and remembers dismissal', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .click();
  await expect(
    page.getByRole('dialog', { name: 'Stay a step closer.' }),
  ).toHaveCount(0);
  await page.clock.fastForward(59000);
  await expect(
    page.getByRole('dialog', { name: 'Stay a step closer.' }),
  ).toHaveCount(0);
  await page.clock.fastForward(1500);
  const modal = page.getByRole('dialog', { name: 'Stay a step closer.' });
  await expect(modal).toBeVisible();
  let submitted: unknown;
  await page.route('**/api/v1/newsletter/subscribe', async (route) => {
    submitted = route.request().postDataJSON();
    await route.fulfill({
      status: 202,
      json: { accepted: true, dryRun: true },
    });
  });
  await modal.getByLabel('Full name').fill('Synthetic Browser Reader');
  await modal
    .getByLabel('Email address')
    .fill('browser-reader@example.invalid');
  await modal
    .getByRole('button', {
      name: 'Subscribe to scholarship posts',
      exact: true,
    })
    .click();
  expect(submitted).toBeUndefined();
  await modal.getByRole('checkbox').check();
  await modal
    .getByRole('button', {
      name: 'Subscribe to scholarship posts',
      exact: true,
    })
    .click();
  await expect(modal.getByRole('status')).toContainText('no email was sent');
  expect(submitted).toEqual({
    name: 'Synthetic Browser Reader',
    email: 'browser-reader@example.invalid',
    consent: true,
  });
  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  await page.reload();
  await page.clock.fastForward(61000);
  await expect(modal).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Scholarship emails', exact: true })
    .click();
  await expect(modal).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
});
test('confirmation and unsubscribe require an explicit button, not a GET side effect', async ({
  page,
}) => {
  const token = 'a'.repeat(64);
  let posts = 0;
  await page.route('**/api/v1/newsletter/confirm', async (route) => {
    posts++;
    await route.fulfill({ status: 200, json: { confirmed: true } });
  });
  await page.goto('/newsletter/confirm?token=' + token);
  expect(posts).toBe(0);
  await page.getByRole('button', { name: 'Confirm my subscription' }).click();
  await expect(page.getByRole('status')).toContainText(
    'subscription is confirmed',
  );
  expect(posts).toBe(1);
  await page.route('**/api/v1/newsletter/unsubscribe', (route) =>
    route.fulfill({ status: 200, json: { unsubscribed: true } }),
  );
  await page.goto('/newsletter/unsubscribe?token=' + token);
  await page.getByRole('button', { name: 'Unsubscribe me' }).click();
  await expect(page.getByRole('status')).toContainText('unsubscribed');
});

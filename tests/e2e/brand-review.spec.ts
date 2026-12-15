import { test, expect, type Page } from '@playwright/test';
async function login(
  page: Page,
  email: string,
  password: string,
  staff = false,
) {
  await page.goto(staff ? '/staff/login' : '/admin/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(staff ? '**/admin/scholarships' : '**/admin');
}
test('provided brand, favicon and illustrations appear in the public experience', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.locator('.hero-sunrise-home .graduation-cap'),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Scholara', exact: true }).first(),
  ).toHaveAttribute('src', '/brand/public/brand/scholara-logo-dark.svg');
  await expect(
    page.locator('link[rel="icon"][href="/favicon.ico"]'),
  ).toHaveCount(1);
  expect((await page.request.get('/favicon.ico')).status()).toBe(200);
  const manifest = await (
    await page.request.get('/manifest.webmanifest')
  ).json();
  expect(manifest.icons).toHaveLength(2);
  const cards = page.locator('.scholarship-card');
  expect(await cards.count()).toBeGreaterThan(0);
  for (const card of await cards.all())
    expect(
      await card.locator('img,.scholarship-illustration').count(),
    ).toBeGreaterThan(0);
  await expect(
    page
      .locator('footer')
      .getByText('Big ambitions. Clear opportunities.', { exact: true }),
  ).toBeVisible();
});
test('staff completes an AI draft, uploads its photo before the summary and removes it from both review queues', async ({
  browser,
  page,
}) => {
  test.skip(
    !process.env.E2E_AI_DRAFT_ID || !process.env.E2E_PHOTO_URL,
    'Isolated review fixture required',
  );
  await login(
    page,
    process.env.E2E_ADMIN_EMAIL!,
    process.env.E2E_ADMIN_PASSWORD!,
  );
  await page.goto('/admin/recommendations');
  await expect(
    page.getByRole('heading', {
      name: 'Sample Browser AI Review Award',
      exact: true,
    }),
  ).toBeVisible();
  const context = await browser.newContext({
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
  });
  const staff = await context.newPage();
  try {
    await login(
      staff,
      'browser-ai-editor@example.invalid',
      'browser-ai-editor-synthetic-password',
      true,
    );
    await staff.goto(
      '/admin/recommendations/drafts/' + process.env.E2E_AI_DRAFT_ID,
    );
    const upload = staff.locator('input[type="file"]').first();
    expect(
      await upload.evaluate((el) =>
        Boolean(
          el.compareDocumentPosition(
            document.querySelector('textarea[name="summary"]')!,
          ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ),
    ).toBe(true);
    await staff.route('**/api/v1/admin/banners', (r) =>
      r.fulfill({ status: 201, json: { url: process.env.E2E_PHOTO_URL } }),
    );
    await staff.route('**/_next/image?**', (r) =>
      r.fulfill({
        path: 'apps/web/public/brand/public/icon-96.png',
        contentType: 'image/png',
      }),
    );
    await upload.setInputFiles('apps/web/public/brand/public/icon-96.png');
    await expect(
      staff.getByRole('img', { name: 'Selected scholarship photo' }),
    ).toBeVisible();
    await staff.getByLabel('Fictional sample', { exact: false }).check();
    await staff
      .getByLabel(
        'I verified the required facts and official application link; publish this opportunity.',
        { exact: true },
      )
      .check();
    const response = staff.waitForResponse(
      (r) =>
        r.url().includes('/ai-drafts/') &&
        r.url().endsWith('/approve') &&
        r.request().method() === 'POST',
    );
    await staff
      .getByRole('button', { name: 'Approve & publish', exact: true })
      .click();
    const r = await response;
    expect(r.status()).toBe(200);
    const { item } = await r.json();
    expect(item.bannerImageUrl).toBe(process.env.E2E_PHOTO_URL);
    await expect(staff).toHaveURL(/\/admin\/recommendations$/);
    await expect(
      staff.getByRole('heading', {
        name: 'Sample Browser AI Review Award',
        exact: true,
      }),
    ).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByRole('heading', {
        name: 'Sample Browser AI Review Award',
        exact: true,
      }),
    ).toHaveCount(0);
    expect(
      (
        await page.request.delete('/api/v1/admin/scholarships/' + item.id, {
          headers: {
            Origin: new URL(process.env.BASE_URL ?? 'http://localhost:3000')
              .origin,
          },
        })
      ).status(),
    ).toBe(204);
  } finally {
    await context.close();
  }
});

import { expect, test } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'scholara-consent-v1',
      JSON.stringify({
        version: 1,
        analytics: false,
        updatedAt: new Date().toISOString(),
      }),
    );
  });
});
test('public homepage loads and the admin shell stays protected', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
    'type',
    'password',
  );
});
test('admin login is noindex', async ({ page }) => {
  await page.goto('/admin/login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
});
test('login displays a safe error for invalid credentials', async ({
  page,
}) => {
  await page.route('**/api/v1/admin/auth/login', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ error: { message: 'Invalid email or password' } }),
    }),
  );
  await page.goto('/admin/login');
  await page.getByLabel('Email', { exact: true }).fill('invalid@example.com');
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText(
    'Invalid email or password. Please check your credentials and try again.',
  );
});
// Run with a seeded database + explicit test admin. No default production credentials exist.
test('admin can create, publish, edit, and delete a sample', async ({
  page,
}) => {
  test.skip(
    !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD,
    'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the real publishing flow.',
  );
  await page.goto('/admin/login');
  await page
    .getByLabel('Email', { exact: true })
    .fill(process.env.E2E_ADMIN_EMAIL!);
  await page
    .getByLabel('Password', { exact: true })
    .fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/scholarships/new');
  const runId = Date.now();
  const slug = 'sample-e2e-' + runId;
  const title = 'Sample E2E Award ' + runId + ' (FAKE DEMO)';
  await page.getByLabel('Scholarship title', { exact: true }).fill(title);
  await page.getByLabel('URL slug').fill(slug);
  await page
    .getByLabel('University / organization')
    .fill('Sample E2E University');
  await page
    .getByRole('combobox', { name: 'Host country', exact: true })
    .fill('Germany');
  await page
    .getByRole('combobox', { name: 'Host country', exact: true })
    .press('ArrowDown');
  await page
    .getByRole('combobox', { name: 'Host country', exact: true })
    .press('Enter');
  await page
    .getByRole('combobox', { name: 'Eligibility scope', exact: true })
    .selectOption('COUNTRIES');
  await page
    .getByRole('combobox', { name: 'Eligible countries', exact: true })
    .fill('Nigeria');
  await page.getByRole('option', { name: 'Nigeria', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Eligible countries', exact: true })
    .fill('Ghana');
  await page.getByRole('option', { name: 'Ghana', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Excluded countries', exact: true })
    .fill('Canada');
  await page.getByRole('option', { name: 'Canada', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Summary', exact: true })
    .fill('Fictional demo scholarship for browser verification only.');
  await page
    .getByLabel('Description (Markdown)')
    .fill(
      'This is a fake demo award for automated browser verification. Do not apply.',
    );
  await page
    .getByLabel('Direct official application URL')
    .fill('https://example.com/fake');
  await page.getByLabel('Fictional sample').check();
  await page
    .getByRole('button', { name: 'Select all levels', exact: true })
    .click();
  const levels = page.getByRole('group', {
    name: 'Degree levels',
    exact: true,
  });
  for (const checkbox of await levels.getByRole('checkbox').all())
    await expect(checkbox).toBeChecked();
  await levels
    .getByRole('checkbox', { name: 'Internship', exact: true })
    .uncheck();
  await page
    .getByLabel('Coverage, student costs & application documents', {
      exact: true,
    })
    .fill(
      'What is covered: Sample tuition coverage.\nWhat students pay: Sample visa fee — 125 USD.\nDocuments: Sample transcript (required).',
    );

  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/scholarships\/c/);
  expect(
    (await page.request.get('/api/v1/scholarships/' + slug)).status(),
  ).toBe(404);
  await page.getByRole('button', { name: 'Publish →', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Saved');
  const included = await (
    await page.request.get('/api/v1/scholarships?eligibleCountry=NG&q=' + runId)
  ).json();
  const excluded = await (
    await page.request.get('/api/v1/scholarships?eligibleCountry=BJ&q=' + runId)
  ).json();
  expect(included.items.some((s: { slug: string }) => s.slug === slug)).toBe(
    true,
  );
  expect(excluded.total).toBe(0);
  await page.goto('/scholarships/' + slug);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Sample E2E Award',
  );
  await expect(
    page.getByText('Preview listing', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Germany', exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.locator('p').filter({ hasText: 'Eligible countries:' }),
  ).toContainText('Nigeria, Ghana');
  await expect(
    page.locator('p').filter({ hasText: 'Excluded countries:' }),
  ).toContainText('Canada');
  await expect(page.locator('.application-details')).toContainText(
    'Sample visa fee — 125 USD',
  );
  await expect(page.locator('.application-details')).toContainText(
    'Sample tuition coverage',
  );
  await expect(page.locator('.application-details')).toContainText(
    'Sample transcript (required)',
  );
  await page.reload();
  await expect(page.locator('.application-details')).toContainText(
    'Sample transcript (required)',
  );

  await page.goto('/admin/scholarships');
  await page.getByRole('link', { name: title }).click();
  await page
    .getByRole('textbox', { name: 'Summary', exact: true })
    .fill('Updated fictional demo scholarship for verification only.');
  await page.getByRole('button', { name: 'Publish →', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Saved');
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/scholarships$/);
});

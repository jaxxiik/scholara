import { test, expect } from '@playwright/test';
test('homepage has one search and four working quick filters, with immediate sorting', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .first()
    .click();
  await expect(page.getByRole('searchbox')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Update sort' })).toHaveCount(
    0,
  );
  const quick = page.getByRole('navigation', {
    name: 'Quick scholarship filters',
  });
  await expect(quick.getByRole('link')).toHaveCount(4);
  await quick
    .getByRole('link', { name: 'Open Worldwide', exact: true })
    .click();
  await expect(page).toHaveURL(/eligibilityScope=WORLDWIDE/);
  await expect(page.locator('.scholarship-card')).not.toHaveCount(0);
  for (const card of await page.locator('.scholarship-card').all())
    await expect(card).toContainText('Open Worldwide');
  await page
    .getByRole('combobox', { name: 'Sort by', exact: true })
    .selectOption('deadline');
  await expect(page).toHaveURL(/sort=deadline/);
  await expect(page).toHaveURL(/eligibilityScope=WORLDWIDE/);
});
test('cookie choice persists and footer preferences can change it with keyboard support', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Accept All', exact: true }).click();
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('scholara-consent-v1')!),
    ),
  ).toMatchObject({ analytics: true, version: 1 });
  await page.reload();
  await expect(
    page.getByRole('complementary', { name: 'Cookie consent' }),
  ).toHaveCount(0);
  await page
    .locator('footer')
    .getByRole('link', { name: 'Cookie Preferences', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Essential Only', exact: true })
    .click();
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('scholara-consent-v1')!),
    ),
  ).toMatchObject({ analytics: false });
  await page
    .locator('footer')
    .getByRole('link', { name: 'Cookie Preferences', exact: true })
    .click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
test('preview labeling survives banner dismissal and fictional noise is removed from the public UI', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .first()
    .click();
  await expect(page.locator('main')).not.toContainText('FAKE DEMO');
  await expect(page.locator('main')).not.toContainText('coodic');
  await page
    .getByRole('button', { name: 'Dismiss Preview Mode notice' })
    .click();
  await expect(
    page.getByRole('complementary', { name: 'Preview Mode' }),
  ).toHaveCount(0);
  await expect(page.locator('.preview-tag').first()).toHaveText('Preview');
  await page.reload();
  await expect(
    page.getByRole('complementary', { name: 'Preview Mode' }),
  ).toHaveCount(0);
});
test('information pages, FAQ accordion and WhatsApp links work', async ({
  page,
}) => {
  for (const path of [
    '/about',
    '/how-we-verify',
    '/contact',
    '/privacy',
    '/faq',
  ]) {
    const r = await page.goto(path);
    expect(r?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  const question = page.getByText('Does Scholara award scholarships?', {
    exact: true,
  });
  await question.click();
  await expect(
    page.getByText(
      'No. We organize information and link to official providers.',
      { exact: false },
    ),
  ).toBeVisible();
  await page.goto('/contact');
  await expect(
    page.getByRole('link', { name: '+90 507 814 5939 ↗', exact: true }),
  ).toHaveAttribute('href', 'https://wa.me/905078145939');
});
test('mobile navigation, directory and reduced-motion experience stay usable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .first()
    .click();
  await page.locator('.mobile-menu > summary').click();
  await expect(
    page
      .getByRole('navigation', { name: 'Mobile navigation' })
      .getByRole('link', { name: 'Staff Portal' }),
  ).toHaveCount(0);
  await page.locator('.mobile-menu > summary').click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await expect(
    page.getByRole('combobox', { name: 'Your nationality' }),
  ).not.toBeVisible();
  await page.locator('.filter-drawer > summary').click();
  await expect(
    page.getByRole('combobox', { name: 'Deadline', exact: true }),
  ).toBeVisible();
  expect(
    await page
      .locator('.scholarship-card')
      .first()
      .evaluate((el) => getComputedStyle(el).opacity),
  ).toBe('1');
});

test('homepage contains no staff login links or telephone details', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.locator(
      'a[href^="/admin"],a[href^="/staff"],a[href^="tel:"],a[href*="wa.me"]',
    ),
  ).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('507 814');
  await expect(page.locator('body')).not.toContainText('Staff Portal');
  await page.goto('/staff/login');
  await expect(
    page.getByRole('heading', { name: 'Staff sign in', exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
});

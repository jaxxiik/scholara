import { test, expect } from '@playwright/test';
test('login without JavaScript uses POST and renders an inline credential error without leaking passwords', async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
  });
  const page = await context.newPage();
  try {
    await page.goto('/admin/login');
    await expect(page.locator('form')).toHaveAttribute('method', 'post');
    await page
      .getByLabel('Email', { exact: true })
      .fill('invalid-fallback@example.invalid');
    await page
      .getByLabel('Password', { exact: true })
      .fill('synthetic-invalid-password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/login\?error=invalid$/);
    await expect(page.locator('form').getByRole('alert')).toContainText(
      'Invalid email or password. Please check your credentials and try again.',
    );
    expect(page.url()).not.toContain('synthetic-invalid-password');
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  } finally {
    await context.close();
  }
});
test('legacy credential query strings are removed from private login URLs', async ({
  page,
}) => {
  for (const route of ['/admin/login', '/staff/login']) {
    await page.goto(
      route + '?email=synthetic%40example.invalid&password=synthetic-old-query',
    );
    await expect(page).toHaveURL(new RegExp(route + '$'));
    expect(page.url()).not.toContain('password=');
  }
});

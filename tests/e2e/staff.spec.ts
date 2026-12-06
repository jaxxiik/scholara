import { test, expect, type Page } from '@playwright/test';
async function login(page: Page, email: string, password: string) {
  await page.goto(
    email === process.env.E2E_ADMIN_EMAIL ? '/admin/login' : '/staff/login',
  );
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
test('login provides accessible credential errors, visibility toggle and submit feedback', async ({
  page,
}) => {
  await page.route('**/api/v1/admin/auth/login', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: '{}',
    });
  });
  await page.goto('/admin/login');
  await page
    .getByLabel('Email', { exact: true })
    .fill('invalid@example.invalid');
  await page.getByLabel('Password', { exact: true }).fill('incorrect-password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
    'type',
    'text',
  );
  await page.getByRole('button', { name: 'Hide password' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Signing in…' }),
  ).toBeDisabled();
  await expect(page.locator('.loading-spinner')).toBeVisible();
  await expect(page.locator('form').getByRole('alert')).toHaveText(
    'Invalid email or password. Please check your credentials and try again.',
  );
  await expect(page.getByLabel('Email', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(page.getByLabel('Email', { exact: true })).toHaveCSS(
    'border-top-color',
    'rgb(185, 28, 28)',
  );
});
test('Admin creates an Editor, requires a private password, approves a submission and revokes access', async ({
  page,
  browser,
}) => {
  test.skip(
    !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD,
    'Local test admin required',
  );
  const run = Date.now(),
    email = 'browser-staff-' + run + '@example.invalid',
    name = 'Browser Staff ' + run,
    temp = 'synthetic-editor-temporary-password',
    password = 'synthetic-editor-personal-password';
  await login(
    page,
    process.env.E2E_ADMIN_EMAIL!,
    process.env.E2E_ADMIN_PASSWORD!,
  );
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/team');
  const add = page
    .getByRole('heading', { name: 'Add Editor', exact: true })
    .locator('..');
  await add.getByLabel('Name', { exact: true }).fill(name);
  await add.getByLabel('Email', { exact: true }).fill(email);
  await add.getByLabel('Temporary password', { exact: true }).fill(temp);
  await add.getByRole('button', { name: 'Add staff member' }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  const editorContext = await browser.newContext({
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
  });
  const editor = await editorContext.newPage();
  try {
    await login(editor, email, temp);
    await expect(editor).toHaveURL(/\/admin\/password$/);
    await editor.getByLabel('Current password', { exact: true }).fill(temp);
    await editor.getByLabel('New password', { exact: true }).fill(password);
    await editor
      .getByRole('button', { name: 'Change password and sign in again' })
      .click();
    await expect(editor).toHaveURL(/\/staff\/login\?passwordChanged=true/);
    await login(editor, email, password);
    await expect(editor).toHaveURL(/\/admin\/scholarships$/);
    const nav = editor.getByRole('navigation', { name: 'Administration' });
    await expect(nav.getByRole('link', { name: 'Team & Staff' })).toHaveCount(
      0,
    );
    await expect(nav.getByRole('link', { name: 'Site Settings' })).toHaveCount(
      0,
    );
    await editor.goto('/admin/team');
    await expect(editor).toHaveURL(/\/admin\/scholarships$/);
    await editor.goto('/admin/scholarships/new');
    await expect(
      editor.getByRole('button', { name: 'Publish →', exact: true }),
    ).toHaveCount(0);
    await expect(
      editor.getByRole('button', { name: 'Verify official link' }),
    ).toHaveCount(0);
    const slug = 'sample-browser-staff-' + run;
    await editor
      .getByLabel('Scholarship title', { exact: true })
      .fill('Sample Staff Award ' + run);
    await editor
      .getByLabel('URL slug (lowercase-hyphenated)', { exact: true })
      .fill(slug);
    await editor
      .getByLabel('University / organization', { exact: true })
      .fill('Sample Staff Institute');
    const country = editor.getByRole('combobox', {
      name: 'Host country',
      exact: true,
    });
    await country.fill('Germany');
    await country.press('ArrowDown');
    await country.press('Enter');
    await editor
      .getByRole('textbox', { name: 'Summary', exact: true })
      .fill('Fictional sample scholarship for staff browser verification.');
    await editor
      .getByLabel('Description (Markdown)', { exact: true })
      .fill('This is a fictional staff workflow fixture, not an opportunity.');
    await editor
      .getByLabel('Direct official application URL', { exact: true })
      .fill('https://example.com/preview');
    await editor.getByLabel('Fictional sample', { exact: false }).check();
    await editor
      .getByRole('button', { name: 'Save draft', exact: true })
      .click();
    await expect(editor).toHaveURL(/\/admin\/scholarships\/c/);
    const id = new URL(editor.url()).pathname.split('/').at(-1)!;
    await expect(
      editor.getByText('Posted by: ' + name, { exact: true }),
    ).toBeVisible();
    await expect(
      editor.getByRole('button', { name: 'Delete', exact: true }),
    ).toHaveCount(0);
    await editor
      .getByRole('button', { name: 'Submit for Admin Verification' })
      .click();
    await expect(editor.getByRole('status')).toContainText('Saved');
    await editor.goto('/admin/scholarships');
    await expect(
      editor.getByRole('cell', {
        name: 'Pending Admin Verification',
        exact: true,
      }),
    ).toBeVisible();
    await page.goto('/admin/moderation');
    const submission = page
      .locator('article')
      .filter({ hasText: 'Sample Staff Award ' + run });
    await expect(submission).toContainText('Posted by: ' + name);
    await submission
      .getByRole('button', { name: 'Approve', exact: true })
      .click();
    await expect(submission).toHaveCount(0);
    await page.goto('/admin/team');
    const member = page
      .locator('article')
      .filter({ has: page.getByRole('heading', { name, exact: true }) });
    await member.getByRole('button', { name: 'Suspend', exact: true }).click();
    await expect(
      member.getByRole('button', { name: 'Activate', exact: true }),
    ).toBeVisible();
    expect((await editor.request.get('/api/v1/admin/auth/me')).status()).toBe(
      401,
    );
    await member.getByRole('button', { name: 'Activate', exact: true }).click();
    await expect(
      member.getByRole('button', { name: 'Suspend', exact: true }),
    ).toBeVisible();
    expect((await editor.request.get('/api/v1/admin/auth/me')).status()).toBe(
      401,
    );
    page.on('dialog', (d) => d.accept());
    await member.getByRole('button', { name: 'Revoke access' }).click();
    await expect(member).toContainText('Access revoked');
    await page.goto('/admin/scholarships/' + id);
    await expect(
      page.getByText('Posted by: ' + name, { exact: true }),
    ).toBeVisible();
    expect(
      (
        await page.request.delete('/api/v1/admin/scholarships/' + id, {
          headers: { Origin: process.env.BASE_URL ?? 'http://localhost:3000' },
        })
      ).status(),
    ).toBe(204);
  } finally {
    await editorContext.close();
  }
});
test('Admin manages public FAQ entries and reviews contact inquiries', async ({
  page,
}) => {
  test.skip(
    !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD,
    'Local test admin required',
  );
  const run = Date.now(),
    question = 'Browser FAQ ' + run,
    message = 'A private browser inquiry for verification ' + run;
  await page.goto('/contact');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .first()
    .click();
  await page.getByLabel('Your name', { exact: true }).fill('Browser Contact');
  await page
    .getByLabel('Email address', { exact: true })
    .fill('browser-contact-' + run + '@example.invalid');
  await page.getByLabel('Your message', { exact: true }).fill(message);
  await page.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(page.getByRole('status')).toContainText('received');
  await login(
    page,
    process.env.E2E_ADMIN_EMAIL!,
    process.env.E2E_ADMIN_PASSWORD!,
  );
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/inquiries');
  const inquiry = page.locator('article').filter({ hasText: message });
  await expect(inquiry).toBeVisible();
  await inquiry
    .getByRole('button', { name: 'Mark resolved', exact: true })
    .click();
  await expect(inquiry).toContainText('Resolved');
  await page.goto('/admin/faqs');
  const add = page
    .getByRole('heading', { name: 'Add FAQ', exact: true })
    .locator('..');
  await add.getByLabel('Question', { exact: true }).fill(question);
  await add
    .getByLabel('Answer', { exact: true })
    .fill('A clear answer published through the administrator workflow.');
  await add.getByLabel('Published', { exact: true }).check();
  await add.getByRole('button', { name: 'Add FAQ', exact: true }).click();
  await expect(page.locator('input[value="' + question + '"]')).toBeVisible();
  await page.goto('/faq');
  await page.getByText(question, { exact: true }).click();
  await expect(
    page.getByText(
      'A clear answer published through the administrator workflow.',
      { exact: true },
    ),
  ).toBeVisible();
  await page.goto('/admin/faqs');
  const form = page
    .locator('form')
    .filter({ has: page.locator('input[value="' + question + '"]') });
  page.on('dialog', (d) => d.accept());
  await form.getByRole('button', { name: 'Delete FAQ' }).click();
  await expect(page.locator('input[value="' + question + '"]')).toHaveCount(0);
});

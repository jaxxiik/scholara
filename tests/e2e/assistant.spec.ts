import { expect, test } from '@playwright/test';
test('assistant opens accessibly, uses starters, shows grounded sources and clears private session', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .click();
  await expect(
    page.getByRole('dialog', { name: 'Ask Scholara AI' }),
  ).toHaveCount(0);
  const questions: unknown[] = [];
  await page.route('**/api/v1/assistant', async (route) => {
    questions.push(route.request().postDataJSON());
    await route.fulfill({
      json: {
        mode: 'AI',
        answer: [
          'No matching published listings are available right now. Preview samples are excluded.',
        ],
        sources: [
          {
            title: 'Open these search filters',
            href: '/scholarships?eligibilityScope=WORLDWIDE&englishRequirement=WAIVED',
          },
        ],
      },
    });
  });
  await page.getByRole('button', { name: 'Ask Scholara AI' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ask Scholara AI' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Your question')).toBeFocused();
  await expect(dialog).toContainText(
    'Questions may be sent to Google Gemini or Groq',
  );
  await dialog
    .getByRole('button', {
      name: 'Show scholarships open worldwide',
      exact: true,
    })
    .click();
  await expect(dialog.getByRole('log')).toContainText(
    'Preview samples are excluded',
  );
  expect(questions[0]).toEqual({
    message: 'Show scholarships open worldwide',
    previousQuestions: [],
  });
  await expect(
    dialog.getByRole('link', { name: 'Open these search filters' }),
  ).toHaveAttribute(
    'href',
    '/scholarships?eligibilityScope=WORLDWIDE&englishRequirement=WAIVED',
  );
  await dialog.getByLabel('Your question').fill('And without IELTS?');
  await dialog.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.locator('.assistant-turn')).toHaveCount(2);
  expect(questions[1]).toEqual({
    message: 'And without IELTS?',
    previousQuestions: ['Show scholarships open worldwide'],
  });
  await dialog.getByRole('button', { name: 'Clear conversation' }).click();
  await expect(dialog.locator('.assistant-turn')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Ask Scholara AI' }),
  ).toBeFocused();
  await page.goto('/admin/login');
  await expect(
    page.getByRole('button', { name: 'Ask Scholara AI' }),
  ).toHaveCount(0);
});
test('mobile assistant handles rate limits and unavailable AI without overflow or chat persistence', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .click();
  let count = 0;
  await page.route('**/api/v1/assistant', async (route) => {
    count++;
    await route.fulfill(
      count === 1
        ? { status: 429, json: { error: { message: 'limited' } } }
        : {
            json: {
              mode: 'BASIC',
              answer: [
                'AI interpretation is temporarily unavailable. Browse the directory filters.',
              ],
              sources: [{ title: 'Find Scholarships', href: '/scholarships' }],
            },
          },
    );
  });
  await page.getByRole('button', { name: 'Ask Scholara AI' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ask Scholara AI' });
  await dialog
    .getByRole('button', { name: 'What costs are covered?', exact: true })
    .click();
  await expect(dialog.getByRole('alert')).toContainText('Too many questions');
  await expect(dialog.getByLabel('Your question')).toBeEnabled();
  await dialog
    .getByRole('button', { name: 'How do you verify listings?', exact: true })
    .click();
  await expect(dialog.getByRole('log')).toContainText('Basic mode');
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await dialog.getByRole('button', { name: 'Close assistant' }).click();
  await page.getByRole('button', { name: 'Ask Scholara AI' }).click();
  await expect(page.locator('.assistant-turn')).toHaveCount(0);
});
test('assistant starter uses the live published FAQ API even without provider keys', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .click();
  await page.getByRole('button', { name: 'Ask Scholara AI' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ask Scholara AI' });
  await dialog
    .getByRole('button', { name: 'How do you verify listings?', exact: true })
    .click();
  await expect(dialog.getByRole('log')).toContainText('availability check');
  await expect(
    dialog.getByRole('link', { name: 'Published FAQs', exact: true }),
  ).toHaveAttribute('href', '/faq');
});

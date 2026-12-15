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
  await expect(dialog.locator('#assistant-disclosure')).not.toContainText(
    /Gemini|Groq/,
  );
  await expect(dialog).toContainText(
    'Don’t share personal details, passwords or documents.',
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
    previousScholarshipSlugs: [],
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
    previousScholarshipSlugs: [],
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
test('assistant greets naturally and preserves listing references for a follow-up', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .click();
  await page.getByRole('button', { name: 'Ask Scholara AI' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ask Scholara AI' });
  await dialog.getByLabel('Your question').fill('hello');
  await dialog.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.getByRole('log')).toContainText('Hi!');
  await expect(dialog.getByRole('log')).toContainText('Scholara guide');
  const requests: unknown[] = [];
  await page.route('**/api/v1/assistant', async (route) => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({
      json: {
        mode: 'AI',
        answer: [
          requests.length === 1
            ? 'Here is a current award.'
            : 'Its document requirements are Not specified. Check the official portal.',
        ],
        sources: [
          {
            title: 'Synthetic test award',
            href: '/scholarships/synthetic-chat-award',
          },
        ],
      },
    });
  });
  await dialog.getByLabel('Your question').fill('Show current scholarships');
  await dialog.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.getByRole('log')).toContainText(
    'Here is a current award',
  );
  await dialog
    .getByLabel('Your question')
    .fill('What documents does the first one need?');
  await dialog.getByRole('button', { name: 'Send question' }).click();
  await expect(dialog.getByRole('log')).toContainText(
    'document requirements are Not specified',
  );
  expect(requests[1]).toMatchObject({
    previousScholarshipSlugs: ['synthetic-chat-award'],
  });
});
test('official portal button follows all scholarship information', async ({
  page,
  request,
}) => {
  const response = await request.get('/api/v1/scholarships?limit=100');
  const listings = (await response.json()) as {
    items: { slug: string; isSample: boolean }[];
  };
  const listing = listings.items.find((s) => !s.isSample);
  test.skip(!listing, 'A published non-sample fixture is required.');
  await page.goto('/scholarships/' + listing!.slug);
  const portal = page.getByRole('region', {
    name: 'Official scholarship portal',
  });
  await expect(
    portal.getByRole('link', { name: 'Visit the official site' }),
  ).toBeVisible();
  expect(
    await portal.evaluate(
      (el) =>
        [...el.parentElement!.children]
          .filter((child) => child.tagName !== 'SCRIPT')
          .at(-1) === el,
    ),
  ).toBe(true);
  await expect(page.locator('.detail-header [data-official-link]')).toHaveCount(
    0,
  );
  await expect(portal.getByRole('link')).toHaveAttribute(
    'rel',
    'noopener noreferrer nofollow',
  );
  let question: unknown;
  await page.route('**/api/v1/assistant', async (route) => {
    question = route.request().postDataJSON();
    await route.fulfill({
      json: {
        mode: 'BASIC',
        answer: [
          'Application documents: Not specified. Check the official site.',
        ],
        sources: [
          {
            title: 'Current scholarship',
            href: '/scholarships/' + listing!.slug,
          },
        ],
      },
    });
  });
  await page
    .getByRole('button', { name: 'Essential Only', exact: true })
    .click();
  await page.getByRole('button', { name: 'Ask Scholara AI' }).click();
  const chat = page.getByRole('dialog', { name: 'Ask Scholara AI' });
  await chat
    .getByLabel('Your question')
    .fill('What documents does this scholarship need?');
  await chat.getByRole('button', { name: 'Send question' }).click();
  await expect(chat.getByRole('log')).toContainText(
    'Application documents: Not specified',
  );
  expect(question).toMatchObject({ previousScholarshipSlugs: [listing!.slug] });
});

import { expect, it, vi } from 'vitest';
import request from 'supertest';
vi.mock('./services/assistant', () => ({
  askAssistant: vi.fn().mockResolvedValue({
    mode: 'AI',
    answer: ['Published information'],
    sources: [],
  }),
}));
import { createApp } from './app';
import { askAssistant } from './services/assistant';
const app = createApp();
it('requires trusted Origin, validates input and responds without cookies or storage', async () => {
  expect(
    (await request(app).post('/api/v1/assistant').send({ message: 'hello' }))
      .status,
  ).toBe(403);
  expect(
    (
      await request(app)
        .post('/api/v1/assistant')
        .set('Origin', 'https://evil.invalid')
        .send({ message: 'hello' })
    ).status,
  ).toBe(403);
  expect(
    (
      await request(app)
        .post('/api/v1/assistant')
        .set('Origin', 'http://localhost:3000')
        .send({ message: 'hello', context: 'private' })
    ).status,
  ).toBe(400);
  const r = await request(app)
    .post('/api/v1/assistant')
    .set('Origin', 'http://localhost:3000')
    .send({ message: 'How do you verify listings?' });
  expect(r.status).toBe(200);
  expect(r.headers['set-cookie']).toBeUndefined();
  expect(r.headers['cache-control']).toBe('no-store');
  expect(askAssistant).toHaveBeenCalledWith({
    message: 'How do you verify listings?',
    previousQuestions: [],
  });
});
it('rate limits public AI requests separately from general browsing', async () => {
  let status = 0;
  for (let i = 0; i < 9; i++)
    status = (
      await request(app)
        .post('/api/v1/assistant')
        .set('Origin', 'http://localhost:3000')
        .send({ message: 'hello' })
    ).status;
  expect(status).toBe(429);
  expect((await request(app).get('/health')).status).toBe(200);
});

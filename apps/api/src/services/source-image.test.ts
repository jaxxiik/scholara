import { beforeEach, expect, it, vi } from 'vitest';
vi.mock('./safe-fetch', async () => ({
  ...(await vi.importActual<typeof import('./safe-fetch')>('./safe-fetch')),
  safeFetch: vi.fn(),
}));
vi.mock('../providers/image-storage', () => ({
  imageStorage: { upload: vi.fn() },
}));
import { safeFetch } from './safe-fetch';
import { imageStorage } from '../providers/image-storage';
import { sourceImage, sourceImageUrl } from './source-image';
beforeEach(() => vi.resetAllMocks());
it('uses explicit source image metadata and rejects private or fabricated image URLs', () => {
  expect(
    sourceImageUrl(
      '<meta property="og:image" content="/award.jpg">',
      'https://university.example/award',
    ),
  ).toBe('https://university.example/award.jpg');
  expect(
    sourceImageUrl(
      '<meta property="og:image" content="http://127.0.0.1/private">',
      'https://university.example/',
    ),
  ).toBeNull();
  expect(
    sourceImageUrl('<h1>No image</h1>', 'https://university.example/'),
  ).toBeNull();
});
it('fetches bounded public bytes and sends them through the existing image storage interface', async () => {
  const bytes = Buffer.from('synthetic-image');
  vi.mocked(safeFetch).mockResolvedValue({
    url: 'https://university.example/a.png',
    status: 200,
    headers: { 'content-type': 'image/png' },
    body: '',
    bytes,
  });
  vi.mocked(imageStorage.upload).mockResolvedValue(
    'https://storage.example/award.webp',
  );
  expect(
    await sourceImage(
      '<meta property="og:image" content="/a.png">',
      'https://university.example/',
      new AbortController().signal,
    ),
  ).toBe('https://storage.example/award.webp');
  expect(safeFetch).toHaveBeenCalledWith(
    'https://university.example/a.png',
    expect.objectContaining({ binary: true, maxBytes: 5000000 }),
  );
  expect(imageStorage.upload).toHaveBeenCalledWith(bytes);
});
it('never treats HTML as an image or invents an image when import fails', async () => {
  vi.mocked(safeFetch).mockResolvedValue({
    url: 'https://university.example/a',
    status: 200,
    headers: { 'content-type': 'text/html' },
    body: '',
    bytes: Buffer.from('html'),
  });
  expect(
    await sourceImage(
      '<meta property="og:image" content="/a">',
      'https://university.example/',
      new AbortController().signal,
    ),
  ).toBeNull();
  expect(imageStorage.upload).not.toHaveBeenCalled();
});

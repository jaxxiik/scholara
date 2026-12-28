import { describe, expect, it } from 'vitest';
import { socialMetadata } from './social-metadata';
const page = { title: 'About', description: 'About us', url: '/about' };
describe('social metadata', () => {
  it('always includes the default share image', () => {
    const result = socialMetadata(page);
    for (const value of [result.openGraph, result.twitter])
      expect(value?.images).toEqual([
        expect.objectContaining({ url: '/brand/og-image.png' }),
      ]);
  });
  it('prefers a scholarship photo and falls back when it is missing', () => {
    const image = { url: 'https://images.example/a.webp', alt: 'Award' };
    expect(socialMetadata({ ...page, image }).openGraph?.images).toEqual([
      image,
    ]);
    expect(
      socialMetadata({ ...page, image: null }).openGraph?.images,
    ).toHaveLength(1);
  });
});

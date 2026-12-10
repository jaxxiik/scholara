import { load } from 'cheerio';
import { safeFetch, publicUrl } from './safe-fetch';
import { imageStorage } from '../providers/image-storage';
export function sourceImageUrl(html: string, base: string) {
  const $ = load(html);
  const value =
    $('meta[property="og:image"]').attr('content') ??
    $('meta[name="twitter:image"]').attr('content');
  if (!value) return null;
  try {
    return publicUrl(new URL(value, base).href).href;
  } catch {
    return null;
  }
}
export async function sourceImage(
  html: string,
  base: string,
  signal: AbortSignal,
) {
  const url = sourceImageUrl(html, base);
  if (!url) return null;
  try {
    const result = await safeFetch(url, {
      signal,
      binary: true,
      maxBytes: 5_000_000,
      accept: 'image/jpeg,image/png,image/webp',
    });
    if (
      result.status < 200 ||
      result.status >= 300 ||
      !result.bytes ||
      !/^image\/(?:jpeg|png|webp)(?:;|$)/i.test(
        String(result.headers['content-type']),
      )
    )
      return null;
    return await imageStorage.upload(result.bytes);
  } catch {
    signal.throwIfAborted();
    return null;
  }
}

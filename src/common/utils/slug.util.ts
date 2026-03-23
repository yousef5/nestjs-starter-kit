import { MAX_SLUG_LENGTH } from '../constants/index.js';

export function generateSlug(
  text: string,
  options?: { suffix?: string; maxLength?: number },
): string {
  const maxLength = options?.maxLength ?? MAX_SLUG_LENGTH;

  let slug = text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (options?.suffix) {
    slug = `${slug}-${options.suffix}`;
  }

  if (slug.length > maxLength) {
    slug = slug.substring(0, maxLength);
    const lastHyphen = slug.lastIndexOf('-');
    if (lastHyphen > 0) {
      slug = slug.substring(0, lastHyphen);
    }
  }

  return slug;
}

export async function generateUniqueSlug(
  baseText: string,
  existsCheck: (slug: string) => Promise<boolean>,
): Promise<string> {
  const baseSlug = generateSlug(baseText);
  let slug = baseSlug;
  let counter = 0;

  while (await existsCheck(slug)) {
    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  return slug;
}

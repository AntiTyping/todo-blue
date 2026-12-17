export const MAX_TAG_LENGTH = 30;

/**
 * Cleans up raw tag input: trims, strips one leading `#`, collapses inner
 * whitespace, lowercases and caps the length. Returns null if nothing is left.
 */
export function normalizeTag(raw: string): string | null {
  const tag = raw
    .trim()
    .replace(/^#/, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .slice(0, MAX_TAG_LENGTH)
    .trim();
  return tag === '' ? null : tag;
}

/**
 * Returns a new array with the normalised tag appended, or the same array if
 * the tag is invalid or already present.
 */
export function addTag(tags: string[], raw: string): string[] {
  const tag = normalizeTag(raw);
  if (tag === null || tags.includes(tag)) return tags;
  return [...tags, tag];
}

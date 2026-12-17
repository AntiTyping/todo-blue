import { addTag, MAX_TAG_LENGTH, normalizeTag } from './tags';

describe('normalizeTag', () => {
  it('trims surrounding whitespace', () => {
    expect(normalizeTag('  work  ')).toBe('work');
  });

  it('strips a single leading #', () => {
    expect(normalizeTag('#work')).toBe('work');
    expect(normalizeTag('##work')).toBe('#work');
  });

  it('lowercases', () => {
    expect(normalizeTag('WoRk')).toBe('work');
  });

  it('collapses inner whitespace', () => {
    expect(normalizeTag('deep   \t work')).toBe('deep work');
  });

  it.each(['', '   ', '#', ' # '])('returns null for %j', (raw) => {
    expect(normalizeTag(raw)).toBeNull();
  });

  it(`truncates to ${MAX_TAG_LENGTH} characters`, () => {
    expect(normalizeTag('a'.repeat(40))).toBe('a'.repeat(MAX_TAG_LENGTH));
  });
});

describe('addTag', () => {
  it('appends a new normalised tag without mutating the input', () => {
    const tags = ['home'];
    const result = addTag(tags, ' #Work ');
    expect(result).toEqual(['home', 'work']);
    expect(tags).toEqual(['home']);
  });

  it('ignores a case-insensitive duplicate and returns the same array', () => {
    const tags = ['work'];
    expect(addTag(tags, 'WORK')).toBe(tags);
    expect(addTag(tags, '#work')).toBe(tags);
  });

  it('ignores invalid input and returns the same array', () => {
    const tags = ['work'];
    expect(addTag(tags, '   ')).toBe(tags);
    expect(addTag(tags, '#')).toBe(tags);
  });
});

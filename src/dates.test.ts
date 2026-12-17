import {
  addDays,
  compareISO,
  daysBetween,
  formatRelative,
  fromISODate,
  isISODate,
  toISODate,
  todayISO,
} from './dates';

describe('toISODate', () => {
  it('formats using local date parts, zero-padded', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toISODate(new Date(2026, 11, 16))).toBe('2026-12-16');
  });

  it('uses the local day even just before midnight', () => {
    expect(toISODate(new Date(2026, 11, 16, 23, 59, 59))).toBe('2026-12-16');
    expect(toISODate(new Date(2026, 11, 17, 0, 0, 1))).toBe('2026-12-17');
  });
});

describe('todayISO', () => {
  it('reads the injected clock', () => {
    expect(todayISO(() => new Date(2026, 11, 16, 9))).toBe('2026-12-16');
  });
});

describe('isISODate / fromISODate', () => {
  it('validates the shape', () => {
    expect(isISODate('2026-12-16')).toBe(true);
    expect(isISODate('2026-1-6')).toBe(false);
    expect(isISODate('someday')).toBe(false);
    expect(isISODate(null)).toBe(false);
  });

  it('parses to local midnight', () => {
    const d = fromISODate('2026-12-16');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 16, 0]);
  });

  it('throws for invalid input', () => {
    expect(() => fromISODate('nope')).toThrow();
  });
});

describe('addDays', () => {
  it('adds within a month', () => {
    expect(addDays('2026-12-16', 1)).toBe('2026-12-17');
  });

  it('crosses month ends', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('crosses year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('handles larger offsets', () => {
    expect(addDays('2026-12-16', 30)).toBe('2027-01-15');
  });
});

describe('compareISO / daysBetween', () => {
  it('orders dates', () => {
    expect(compareISO('2026-12-15', '2026-12-16')).toBeLessThan(0);
    expect(compareISO('2026-12-16', '2026-12-16')).toBe(0);
    expect(compareISO('2027-01-01', '2026-12-31')).toBeGreaterThan(0);
  });

  it('counts whole days', () => {
    expect(daysBetween('2026-12-16', '2026-12-17')).toBe(1);
    expect(daysBetween('2026-12-16', '2026-12-15')).toBe(-1);
    expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
  });
});

describe('formatRelative', () => {
  const today = '2026-12-16'; // a Wednesday

  it('names nearby days', () => {
    expect(formatRelative('2026-12-16', today)).toBe('Today');
    expect(formatRelative('2026-12-17', today)).toBe('Tomorrow');
    expect(formatRelative('2026-12-15', today)).toBe('Yesterday');
  });

  it('uses the weekday within the next week', () => {
    expect(formatRelative('2026-12-18', today)).toBe('Friday');
    expect(formatRelative('2026-12-22', today)).toBe('Tuesday');
  });

  it('uses a short date further out', () => {
    expect(formatRelative('2026-12-23', today)).toBe('Dec 23');
    expect(formatRelative('2026-11-01', today)).toBe('Nov 1');
  });

  it('adds the year when it differs', () => {
    expect(formatRelative('2027-01-05', today)).toBe('Jan 5, 2027');
  });
});

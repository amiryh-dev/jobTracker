import { describe, it, expect } from 'vitest';
import { weeklyJoins, nextMilestone } from './referrals.js';

describe('weeklyJoins', () => {
  const now = new Date(2026, 11, 11, 12);
  it('counts friends in the week they joined and keeps a running total', () => {
    const rows = weeklyJoins([{ at: new Date(2026, 11, 8).toISOString() }, { at: new Date(2026, 11, 9).toISOString() }, { at: new Date(2026, 10, 20).toISOString() }], now);
    expect(rows.length).toBe(8);
    expect(rows[7].value).toBe(2);
    expect(rows[7].highlight).toBe(true);
    expect(rows[7].total).toBe(3);
    expect(rows.reduce((s, r) => s + r.value, 0)).toBe(3);
  });
  it('includes friends who joined before the first week in the total', () => {
    const rows = weeklyJoins([{ at: new Date(2026, 0, 5).toISOString() }], now);
    expect(rows[0].total).toBe(1);
    expect(rows[0].value).toBe(0);
  });
  it('handles no friends', () => {
    expect(weeklyJoins([], now).every((r) => r.total === 0)).toBe(true);
    expect(weeklyJoins(undefined, now).length).toBe(8);
  });
});

describe('nextMilestone', () => {
  it('is the next target above the count, then null', () => {
    expect(nextMilestone(0)).toBe(1);
    expect(nextMilestone(3)).toBe(5);
    expect(nextMilestone(25)).toBe(null);
  });
});

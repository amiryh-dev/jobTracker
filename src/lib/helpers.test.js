import { afterEach, describe, expect, it, vi } from 'vitest';
import { colorOf, daysFrom, isLate, isOpen, needsFollowUp } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('job helpers', () => {
  it('uses the wishlist color for unknown statuses', () => {
    expect(colorOf('Unknown')).toBe(colorOf('Wishlist'));
  });

  it('treats offers and rejections as closed', () => {
    expect(isOpen({ status: 'Applied' })).toBe(true);
    expect(isOpen({ status: 'Offer' })).toBe(false);
    expect(isOpen({ status: 'Rejected' })).toBe(false);
  });

  it('flags follow-ups due within seven days only for open jobs', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 5, 12));
    expect(daysFrom('2026-12-12')).toBe(7);
    expect(needsFollowUp({ status: 'Applied', followUpDate: '2026-12-12' })).toBe(true);
    expect(needsFollowUp({ status: 'Applied', followUpDate: '2026-12-13' })).toBe(false);
    expect(needsFollowUp({ status: 'Offer', followUpDate: '2026-12-05' })).toBe(false);
    expect(isLate({ status: 'Applied', followUpDate: '2026-12-05' })).toBe(true);
  });
});

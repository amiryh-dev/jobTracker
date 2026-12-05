import { describe, expect, it } from 'vitest';
import { STATUSES, colorOf, daysFrom, fmtDate, isLate, isOpen, labelOf, needsFollowUp, today, toISO } from './helpers.js';

const inDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
};

describe('status helpers', () => {
  it('shows "Saved" for the Wishlist status stored by the API', () => {
    expect(labelOf('Wishlist')).toBe('Saved');
    expect(labelOf('Offer')).toBe('Offer');
  });

  it('gives every status a color', () => {
    STATUSES.forEach((s) => expect(colorOf(s.key)).toMatch(/^var\(--s-/));
  });

  it('treats Offer and Rejected as closed', () => {
    expect(isOpen({ status: 'Applied' })).toBe(true);
    expect(isOpen({ status: 'Offer' })).toBe(false);
    expect(isOpen({ status: 'Rejected' })).toBe(false);
  });
});

describe('date helpers', () => {
  it('formats YYYY-MM-DD without shifting the day', () => {
    expect(fmtDate('2026-11-28')).toMatch(/Nov\.? 28/);
    expect(fmtDate('')).toBe('');
  });

  it('counts days from today', () => {
    expect(daysFrom(today())).toBe(0);
    expect(daysFrom(inDays(3))).toBe(3);
    expect(daysFrom(inDays(-2))).toBe(-2);
  });
});

describe('follow up rules', () => {
  it('flags an open application whose follow up date has passed', () => {
    expect(isLate({ status: 'Applied', followUpDate: inDays(-1) })).toBe(true);
    expect(isLate({ status: 'Applied', followUpDate: inDays(2) })).toBe(false);
    expect(isLate({ status: 'Offer', followUpDate: inDays(-1) })).toBe(false);
  });

  it('lists follow ups due within the next 7 days', () => {
    expect(Boolean(needsFollowUp({ status: 'Applied', followUpDate: inDays(5) }))).toBe(true);
    expect(Boolean(needsFollowUp({ status: 'Applied', followUpDate: inDays(12) }))).toBe(false);
    expect(Boolean(needsFollowUp({ status: 'Applied', followUpDate: '' }))).toBe(false);
  });
});

import { describe, it, expect } from 'vitest';
import { advancePatch, buildTodos, nextStatus, nextStep, stageIndex } from './workflow.js';
import { toISO, today } from './helpers.js';

const day = (n) => toISO(new Date(Date.now() + n * 864e5));
const job = (o) => ({ id: String(Math.random()), company: 'Acme', position: 'Dev', status: 'Wishlist', ...o });

describe('stages', () => {
  it('knows the order and what comes next', () => {
    expect(stageIndex('Interview')).toBe(2);
    expect(stageIndex('Rejected')).toBe(-1);
    expect(nextStatus('Wishlist')).toBe('Applied');
    expect(nextStatus('Interview')).toBe('Offer');
    expect(nextStatus('Offer')).toBe(null);
    expect(nextStatus('Rejected')).toBe(null);
  });
  it('records the applied date when moving a saved job to Applied', () => {
    expect(advancePatch(job({ status: 'Wishlist' }))).toEqual({ to: 'Applied', patch: { status: 'Applied', appliedDate: today() } });
    expect(advancePatch(job({ status: 'Wishlist', appliedDate: '2026-01-02' })).patch).toEqual({ status: 'Applied' });
    expect(advancePatch(job({ status: 'Offer' }))).toBe(null);
  });
});

describe('nextStep', () => {
  it('saved jobs need an application', () => {
    expect(nextStep(job({ jobLink: 'https://x.ca' })).kind).toBe('apply');
  });
  it('applied jobs follow the follow-up date', () => {
    expect(nextStep(job({ status: 'Applied', followUpDate: day(-2) })).level).toBe('urgent');
    expect(nextStep(job({ status: 'Applied', followUpDate: day(2) })).title).toBe('Follow up in 2 days');
    expect(nextStep(job({ status: 'Applied', followUpDate: day(10) })).kind).toBe('wait');
    expect(nextStep(job({ status: 'Applied', appliedDate: day(-9) })).kind).toBe('followup');
    expect(nextStep(job({ status: 'Applied', appliedDate: day(-1) })).kind).toBe('plan');
  });
  it('interviews count down, then ask for a thank-you and a result', () => {
    const today0 = nextStep(job({ status: 'Interview', interviewDate: day(0), interviewType: 'Technical' }));
    expect(today0.title).toBe('Interview today');
    expect(today0.level).toBe('urgent');
    expect(nextStep(job({ status: 'Interview', interviewDate: day(1) })).title).toBe('Interview tomorrow');
    expect(nextStep(job({ status: 'Interview', interviewDate: day(14) })).level).toBe('later');
    expect(nextStep(job({ status: 'Interview', interviewDate: day(-1) })).kind).toBe('thanks');
    expect(nextStep(job({ status: 'Interview', interviewDate: day(-10) })).kind).toBe('result');
    expect(nextStep(job({ status: 'Interview' })).kind).toBe('plan');
  });
  it('offers need a reply and rejected jobs have nothing left', () => {
    expect(nextStep(job({ status: 'Offer' })).kind).toBe('offer');
    expect(nextStep(job({ status: 'Rejected' }))).toBe(null);
  });
});

describe('buildTodos', () => {
  it('puts upcoming interviews first, even far away, then urgent, soon and later', () => {
    const list = buildTodos([
      job({ id: 'a', company: 'A', status: 'Wishlist' }),
      job({ id: 'b', company: 'B', status: 'Applied', followUpDate: day(-1) }),
      job({ id: 'c', company: 'C', status: 'Interview', interviewDate: day(14) }),
      job({ id: 'd', company: 'D', status: 'Interview', interviewDate: day(1) }),
      job({ id: 'e', company: 'E', status: 'Applied', followUpDate: day(20) }),
      job({ id: 'f', company: 'F', status: 'Rejected' }),
    ]);
    expect(list.map((t) => t.id)).toEqual(['d', 'c', 'b', 'a']);
  });
});

import { describe, it, expect } from 'vitest';
import { buildPlan, planPercent, ROLES } from './goalPlan.js';

describe('buildPlan', () => {
  it('scales the targets with the pace', () => {
    const apply = (pace) => buildPlan('developer', pace).find((g) => g.id === 'apply').target;
    expect([apply('light'), apply('steady'), apply('full')]).toEqual([3, 6, 12]);
  });
  it('adds goals that fit the role', () => {
    const dev = buildPlan('developer', 'steady').map((g) => g.title);
    const design = buildPlan('design', 'steady').map((g) => g.title);
    expect(dev).toContain('Solve coding practice problems');
    expect(design).not.toContain('Solve coding practice problems');
  });
  it('falls back to the general plan and gives every goal a positive target', () => {
    expect(buildPlan('unknown', 'nope').length).toBe(buildPlan('other', 'light').length);
    for (const r of ROLES) for (const g of buildPlan(r.key, 'full')) expect(g.target > 0).toBe(true);
  });
});

describe('planPercent', () => {
  it('averages the progress and ignores anything above a target', () => {
    const plan = [{ id: 'a', target: 4 }, { id: 'b', target: 2 }];
    expect(planPercent(plan, { a: 2, b: 2 })).toBe(75);
    expect(planPercent(plan, { a: 9, b: 9 })).toBe(100);
    expect(planPercent([], {})).toBe(0);
  });
});

import { beforeAll, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { requireAuth, signToken } from '../middleware/auth.js';

beforeAll(() => { process.env.JWT_SECRET = 'unit-test-secret'; });

const run = (authorization) => {
  const req = { headers: authorization ? { authorization } : {} };
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const next = vi.fn();
  requireAuth(req, res, next);
  return { req, res, next };
};

describe('requireAuth middleware', () => {
  it('lets a valid token through and sets req.userId', () => {
    const { req, next, res } = run(`Bearer ${signToken('user-123')}`);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
    expect(req.userId).toBe('user-123');
  });

  it('returns 401 without a token', () => {
    const { res, next } = run();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 for a token signed with another secret', () => {
    const forged = jwt.sign({ sub: 'user-123' }, 'some-other-secret');
    const { res, next } = run(`Bearer ${forged}`);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('signs tokens that expire after 7 days', () => {
    const { iat, exp } = jwt.decode(signToken('user-123'));
    expect(exp - iat).toBe(7 * 24 * 60 * 60);
  });
});

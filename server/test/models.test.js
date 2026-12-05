import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Job, { STATUSES } from '../models/Job.js';
import User from '../models/User.js';

const userId = new mongoose.Types.ObjectId();
const validJob = { user: userId, company: 'Cedar Systems', position: 'Co-op' };

describe('Job model', () => {
  it('accepts a minimal valid job and defaults the status to Applied', () => {
    const job = new Job(validJob);
    expect(job.validateSync()).toBeUndefined();
    expect(job.status).toBe('Applied');
  });

  it('requires a company and a role', () => {
    const err = new Job({ user: userId }).validateSync();
    expect(err.errors.company.message).toBe('Company is required');
    expect(err.errors.position.message).toBe('Role is required');
  });

  it('only allows the five pipeline statuses', () => {
    expect(STATUSES).toEqual(['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected']);
    expect(new Job({ ...validJob, status: 'Ghosted' }).validateSync().errors.status).toBeDefined();
  });

  it('stores dates as YYYY-MM-DD', () => {
    expect(new Job({ ...validJob, appliedDate: '2026-11-20' }).validateSync()).toBeUndefined();
    expect(new Job({ ...validJob, appliedDate: '20/11/2026' }).validateSync().errors.appliedDate.message)
      .toBe('Dates must look like YYYY-MM-DD');
  });

  it('requires job links to start with http or https', () => {
    expect(new Job({ ...validJob, jobLink: 'https://jobs.example.test/1' }).validateSync()).toBeUndefined();
    expect(new Job({ ...validJob, jobLink: 'jobs.example.test' }).validateSync().errors.jobLink).toBeDefined();
  });

  it('hides internal fields when sent to the client', () => {
    const json = new Job(validJob).toJSON();
    expect(json.id).toBeDefined();
    expect(json._id).toBeUndefined();
    expect(json.user).toBeUndefined();
  });
});

describe('User model', () => {
  it('rejects an invalid email and a short password', () => {
    const err = new User({ name: 'Sam', email: 'nope', password: 'short' }).validateSync();
    expect(err.errors.email.message).toBe('Enter a valid email address');
    expect(err.errors.password).toBeDefined();
  });

  it('lowercases the email', () => {
    expect(new User({ name: 'Sam', email: 'Sam@Example.TEST', password: 'longenough' }).email).toBe('sam@example.test');
  });

  it('never includes the password in JSON output', () => {
    const json = new User({ name: 'Sam', email: 'sam@example.test', password: 'longenough' }).toJSON();
    expect(Object.keys(json).sort()).toEqual(['email', 'id', 'name']);
  });

  it('checks a password against its bcrypt hash', async () => {
    const user = new User({ name: 'Sam', email: 'sam@example.test', password: await bcrypt.hash('correct-horse', 10) });
    expect(await user.comparePassword('correct-horse')).toBe(true);
    expect(await user.comparePassword('wrong')).toBe(false);
  });
});

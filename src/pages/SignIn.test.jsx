import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { useAuth } from '../context/AuthContext.jsx';
import SignIn from './SignIn.jsx';

vi.mock('../context/AuthContext.jsx', () => ({ useAuth: vi.fn() }));
afterEach(cleanup);

function renderSignIn(signIn) {
  vi.mocked(useAuth).mockReturnValue({ signIn });
  render(<MemoryRouter><SignIn /></MemoryRouter>);
}

it('does not send an empty sign-in form', () => {
  const signIn = vi.fn();
  renderSignIn(signIn);
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByRole('alert').textContent).toBe('Enter your email and password.');
  expect(signIn).not.toHaveBeenCalled();
});

it('submits the credentials and displays a sign-in error', async () => {
  const signIn = vi.fn().mockRejectedValue(new Error('Invalid credentials'));
  renderSignIn(signIn);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(signIn).toHaveBeenCalledWith('test@example.com', 'test-password');
  expect(await screen.findByText('Invalid credentials')).toBeTruthy();
});

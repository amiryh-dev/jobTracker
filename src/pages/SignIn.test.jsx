import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import SignIn from './SignIn.jsx';

// A plain fake instead of vi.fn(): Vitest's spy reports a rejected promise as
// unhandled even when the component catches it.
const auth = { calls: [], result: async () => {} };
vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    signIn: (...args) => { auth.calls.push(args); return auth.result(); },
  }),
}));

const renderPage = () => render(<MemoryRouter><SignIn /></MemoryRouter>);

describe('<SignIn /> page', () => {
  beforeEach(() => { auth.calls = []; auth.result = async () => {}; });

  it('asks for both fields before calling the API', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your email and password.');
    expect(auth.calls).toHaveLength(0);
  });

  it('sends the email and password to signIn', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'correct-horse');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(auth.calls).toEqual([['sam@example.test', 'correct-horse']]);
  });

  it('shows the server error when sign in fails', async () => {
    auth.result = async () => { throw new Error('Email or password is incorrect.'); };
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email or password is incorrect.')).toHaveAttribute('role', 'alert');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });
});

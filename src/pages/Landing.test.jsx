import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Landing from './Landing.jsx';

function SignUpProbe() {
  const { state } = useLocation();
  return <p>Sign up page for {state?.email}</p>;
}

const renderLanding = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/signup" element={<SignUpProbe />} />
      </Routes>
    </MemoryRouter>
  );

describe('<Landing /> page', () => {
  it('shows the site name, team logo and main call to action', () => {
    renderLanding();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Every job application in one calm dashboard');
    expect(screen.getAllByRole('img', { name: 'Team Next Step logo' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Start tracking free' })).toHaveAttribute('href', '/signup');
  });

  it('rejects an invalid email in the bottom form', async () => {
    renderLanding();
    await userEvent.type(screen.getByLabelText('Email address'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Start tracking free' }));
    expect(screen.getByRole('alert')).toHaveTextContent('That email does not look right');
  });

  it('passes a valid email on to the sign up page', async () => {
    renderLanding();
    await userEvent.type(screen.getByLabelText('Email address'), 'sam@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Start tracking free' }));
    expect(await screen.findByText('Sign up page for sam@example.test')).toBeInTheDocument();
  });
});

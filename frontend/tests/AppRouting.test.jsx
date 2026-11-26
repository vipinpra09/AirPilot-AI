import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import LandingPage from '../src/pages/LandingPage';
import { getClientId } from '../src/lib/apiClient';

describe('Open-Access Landing & Workspace Identity', () => {
  it('renders direct Dashboard & Household Setup CTAs without Login/Signup walls', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /open dashboard/i })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: /household setup/i })).toHaveAttribute('href', '/onboarding');
    expect(screen.queryByText(/log in/i)).not.toBeInTheDocument();
  });

  it('generates a valid UUID workspace client ID cleanly', () => {
    const id = getClientId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });
});

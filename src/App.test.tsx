import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { AppDataProvider } from './state/AppDataContext';

function renderApp() {
  return render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
}

describe('first visit', () => {
  it('asks for a name, then shows the Today tab with a greeting', async () => {
    const user = userEvent.setup();
    renderApp();

    const input = await screen.findByLabelText('What should we call you?');
    const start = screen.getByRole('button', { name: "Let's start" });
    expect(start).toBeDisabled(); // can't continue with an empty name

    await user.type(input, '  Priya ');
    await user.click(start);

    expect(await screen.findByText("Hi Priya, let's make today count.")).toBeInTheDocument();
  });
});

describe('returning visit', () => {
  it('skips the welcome screen once a name is saved', async () => {
    localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
    renderApp();
    expect(await screen.findByText("Hi Priya, let's make today count.")).toBeInTheDocument();
    expect(screen.queryByLabelText('What should we call you?')).not.toBeInTheDocument();
  });

  it('switches between the three tabs', async () => {
    localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole('button', { name: 'Habits' }));
    expect(screen.getByRole('heading', { name: 'Your habits' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Habits' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('button', { name: 'Productivity' }));
    expect(screen.getByRole('heading', { name: 'Productivity' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByText("Hi Priya, let's make today count.")).toBeInTheDocument();
  });
});

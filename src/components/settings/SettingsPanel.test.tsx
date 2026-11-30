// Settings layout (three cards) and Appearance: Pastel / Vibrant and the "Sticky-note look",
// tested through the real app.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { exportBackup, getSettings, saveTasks } from '../../storage';
import type { Task } from '../../types';

const task = (title: string): Task => ({
  id: title,
  title,
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: new Date().toISOString().slice(0, 10),
  originalPlannedDate: null,
  deadline: null,
  color: 'lemon',
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
});

const html = document.documentElement;

beforeEach(() => {
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
});

afterEach(() => {
  delete html.dataset.theme;
  delete html.dataset.stickyNotes;
});

async function openSettings() {
  const user = userEvent.setup();
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
  await user.click(await screen.findByRole('button', { name: 'Settings' }));
  return { user, settings: screen.getByRole('dialog', { name: 'Settings' }) };
}

describe('Settings layout', () => {
  it('shows three separate cards in order: Appearance, Sounds, Backup', async () => {
    const { settings } = await openSettings();
    const headings = within(settings)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(headings).toEqual(['🎨Appearance', '🎉Sounds (celebration)', '💾Backup']);
    for (const name of ['Appearance', 'Sounds (celebration)', 'Backup']) {
      expect(within(settings).getByRole('region', { name })).toBeInTheDocument();
    }
  });

  it('the sound themes are thin rows, each with its own Preview button', async () => {
    const { settings } = await openSettings();
    const sounds = within(settings).getByRole('region', { name: 'Sounds (celebration)' });
    expect(within(sounds).getAllByRole('radio')).toHaveLength(3);
    expect(within(sounds).getAllByRole('button', { name: /^Preview / })).toHaveLength(3);
    expect(within(sounds).getByRole('checkbox', { name: /celebration sounds/ })).toBeChecked();
    expect(within(sounds).getByRole('slider')).toBeInTheDocument();
  });
});

describe('Settings → Appearance', () => {
  it('is Pastel by default, and switching to Vibrant is instant and saved', async () => {
    const { user, settings } = await openSettings();
    expect(html.dataset.theme).toBe('pastel');
    expect(within(settings).getByRole('radio', { name: /Pastel/ })).toBeChecked();

    await user.click(within(settings).getByRole('radio', { name: /Vibrant/ }));

    expect(html.dataset.theme).toBe('vibrant'); // no reload needed
    expect((await getSettings()).theme).toBe('vibrant');
    expect((await exportBackup(1)).data.settings).toMatchObject({ theme: 'vibrant' });

    await user.click(within(settings).getByRole('radio', { name: /Pastel/ }));
    expect(html.dataset.theme).toBe('pastel');
  });

  it('"Sticky-note look" is off by default and can be switched on', async () => {
    await saveTasks([task('Water the plants')]);
    const { user, settings } = await openSettings();
    const toggle = within(settings).getByRole('checkbox', { name: /Sticky-note look/ });
    expect(toggle).not.toBeChecked();
    expect(html.dataset.stickyNotes).toBeUndefined();

    await user.click(toggle);

    expect(html.dataset.stickyNotes).toBe('on');
    expect((await getSettings()).stickyNoteLook).toBe(true);
    await user.click(toggle);
    expect(html.dataset.stickyNotes).toBeUndefined();
  });

  it('a saved Vibrant theme is used straight away when the app opens', async () => {
    localStorage.setItem('focusflow:settings', JSON.stringify({ theme: 'vibrant' }));
    await openSettings();
    expect(html.dataset.theme).toBe('vibrant');
  });
});

// Backup in Settings and the reminder on the board, tested through the real app
// with "today" fixed to Sunday 29 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { exportBackup, getTasks, saveLastBackupAt, saveTasks } from '../../storage';
import { backupToText } from '../../logic/backup';
import * as files from '../../fileBackup';
import type { Task } from '../../types';

vi.mock('../../fileBackup', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../fileBackup')>()),
  downloadTextFile: vi.fn(),
  canAutoBackupToFile: vi.fn(() => false), // like Safari / Firefox
}));

const task = (title: string): Task => ({
  id: title,
  title,
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-29',
  deadline: null,
  color: { bg: '#DBEAFE', label: '#2563EB' },
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
});

const NOW = new Date(2026, 10, 29, 9, 0);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
  vi.mocked(files.downloadTextFile).mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

const renderApp = () =>
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );

async function openSettings(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Settings' }));
  return screen.getByRole('dialog', { name: 'Settings' });
}

const jsonFile = (text: string, name = 'focusflow-backup-2026-11-20.json') =>
  new File([text], name, { type: 'application/json' });

describe('Settings → Backup', () => {
  it('Export downloads a dated file and updates "Last backup"', async () => {
    await saveTasks([task('Prepare client report')]);
    const user = userEvent.setup();
    renderApp();
    const settings = await openSettings(user);
    expect(within(settings).getByText(/Last backup:/)).toHaveTextContent('Last backup: never');

    await user.click(within(settings).getByRole('button', { name: /Export backup/ }));

    const [text, name] = vi.mocked(files.downloadTextFile).mock.calls[0]!;
    expect(name).toBe('focusflow-backup-2026-11-29.json');
    expect(JSON.parse(text).data.tasks[0].title).toBe('Prepare client report');
    expect(within(settings).getByText(/Last backup:/)).toHaveTextContent('Last backup: today');
  });

  it('hides auto-backup in browsers that cannot do it', async () => {
    const user = userEvent.setup();
    renderApp();
    const settings = await openSettings(user);
    expect(within(settings).queryByText(/Auto-backup/)).not.toBeInTheDocument();
  });

  it('Import asks first, then replaces the data and says "Backup restored"', async () => {
    // Make a backup holding two tasks, then change the current data.
    await saveTasks([task('Gym'), task('Call mom')]);
    const fileText = backupToText(await exportBackup(new Date(2026, 10, 20, 14, 5).getTime()));
    localStorage.removeItem('focusflow:tasks');
    await saveTasks([task('Something else')]);

    const user = userEvent.setup();
    renderApp();
    expect(await screen.findByText('Something else')).toBeInTheDocument();
    const settings = await openSettings(user);
    await user.upload(within(settings).getByLabelText('Choose a backup file'), jsonFile(fileText));

    const ask = await screen.findByRole('dialog', { name: 'Restore backup?' });
    expect(ask).toHaveTextContent(
      'Replace your current data with this backup from 20 Nov 2026, 2:05 PM? (2 tasks)',
    );
    // The date and its "?" are kept together on one line.
    expect(within(ask).getByText('20 Nov 2026, 2:05 PM?').tagName).toBe('STRONG');
    await user.click(within(ask).getByRole('button', { name: 'Replace' }));

    expect(await screen.findByText('Backup restored')).toBeInTheDocument();
    expect((await getTasks()).map((t) => t.title)).toEqual(['Gym', 'Call mom']);
    // "Last backup" becomes the backup file's date (20 Nov = 9 days ago), not "never".
    expect(within(settings).getByText(/Last backup:/)).toHaveTextContent('Last backup: 9 days ago');
    await user.click(within(settings).getByRole('button', { name: 'Close' }));
    expect(screen.getByText('Call mom')).toBeInTheDocument();
    expect(screen.queryByText('Something else')).not.toBeInTheDocument();
  });

  it('Cancel keeps the current data', async () => {
    await saveTasks([task('Gym')]);
    const fileText = backupToText(await exportBackup(1));
    await saveTasks([task('Keep me')]);
    const user = userEvent.setup();
    renderApp();
    const settings = await openSettings(user);
    await user.upload(within(settings).getByLabelText('Choose a backup file'), jsonFile(fileText));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect((await getTasks()).map((t) => t.title)).toContain('Keep me');
  });

  it('shows a friendly message for a file that is not a backup', async () => {
    const user = userEvent.setup();
    renderApp();
    const settings = await openSettings(user);
    await user.upload(
      within(settings).getByLabelText('Choose a backup file'),
      jsonFile('{"hello": 1}', 'notes.json'),
    );
    expect(await within(settings).findByRole('alert')).toHaveTextContent(
      "This file isn't a FocusFlow backup",
    );
    expect(screen.queryByRole('dialog', { name: 'Restore backup?' })).not.toBeInTheDocument();
  });
});

describe('restoring from the welcome screen', () => {
  it('"Have a backup? Restore it" brings back the name and tasks and opens the board', async () => {
    await saveTasks([task('Gym')]);
    const fileText = backupToText(await exportBackup(NOW.getTime())); // made "today"
    localStorage.clear(); // like "Clear cookies and other site data"

    const user = userEvent.setup();
    renderApp();
    expect(await screen.findByLabelText('What should we call you?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restore it' })).toBeInTheDocument();
    await user.upload(screen.getByLabelText('Choose a backup file'), jsonFile(fileText));
    const ask = await screen.findByRole('dialog', { name: 'Restore backup?' });
    await user.click(within(ask).getByRole('button', { name: 'Replace' }));

    expect(await screen.findByText("Hi Priya, let's make today count.")).toBeInTheDocument();
    expect(screen.getByText('Gym')).toBeInTheDocument();
    expect(screen.getByText('Backup restored')).toBeInTheDocument();
    // The backup was made today, so the reminder strip doesn't nag straight away.
    expect(screen.queryByText(/Last backup/)).not.toBeInTheDocument();
  });

  it('shows the friendly message for a wrong file there too', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    renderApp();
    await user.upload(await screen.findByLabelText('Choose a backup file'), jsonFile('oops'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "This file isn't a FocusFlow backup",
    );
    expect(screen.getByLabelText('What should we call you?')).toBeInTheDocument();
  });
});

describe('backup reminder on the board', () => {
  it('is not shown when there are no tasks', async () => {
    renderApp();
    await screen.findByText("Hi Priya, let's make today count.");
    expect(screen.queryByText(/Last backup/)).not.toBeInTheDocument();
  });

  it('is not shown when the last backup is recent', async () => {
    await saveTasks([task('Gym')]);
    await saveLastBackupAt(new Date(2026, 10, 25).getTime());
    renderApp();
    await screen.findByText('Gym');
    expect(screen.queryByText(/Last backup/)).not.toBeInTheDocument();
  });

  it('says how old the backup is, and "Back up now" downloads one', async () => {
    await saveTasks([task('Gym')]);
    await saveLastBackupAt(new Date(2026, 10, 20).getTime());
    const user = userEvent.setup();
    renderApp();
    expect(await screen.findByText(/Last backup: 9 days ago/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back up now' }));
    expect(files.downloadTextFile).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Last backup: 9 days ago/)).not.toBeInTheDocument();
  });

  it('can be hidden for a day', async () => {
    await saveTasks([task('Gym')]);
    const user = userEvent.setup();
    const { unmount } = renderApp();
    expect(await screen.findByText(/Last backup: never/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hide backup reminder for a day' }));
    expect(screen.queryByText(/Last backup: never/)).not.toBeInTheDocument();

    unmount();
    vi.setSystemTime(new Date(2026, 10, 30, 10, 0)); // more than a day later
    renderApp();
    expect(await screen.findByText(/Last backup: never/)).toBeInTheDocument();
  });
});

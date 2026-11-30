// "Protect your tasks 🛡️", tested through the real app. The browser's file features are
// faked as if this were Chrome on a computer (the test browser has none).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { NUDGE_LATER_MS } from '../../logic/backup';
import { getAutoBackupNudge, saveAutoBackupNudge, saveTasks } from '../../storage';
import * as files from '../../fileBackup';
import type { Task } from '../../types';

vi.mock('../../fileBackup', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../fileBackup')>()),
  canAutoBackupToFile: vi.fn(() => true),
  pickAutoBackupFile: vi.fn(async () => null),
  hasWritePermission: vi.fn(async () => true),
  writeTextToFile: vi.fn(async () => true),
}));

const NOW = new Date(2026, 10, 29, 9, 0);
const gym = {
  id: 'gym',
  title: 'Gym',
  category: 'personal',
  priority: 'medium',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-29',
  deadline: null,
  notes: '',
  color: { bg: '#CCFBF1', label: '#0D9488' },
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
} as Task;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
  vi.mocked(files.canAutoBackupToFile).mockReturnValue(true);
  vi.mocked(files.pickAutoBackupFile).mockResolvedValue(null);
});

afterEach(() => {
  vi.useRealTimers();
  window.history.pushState({}, '', '/');
});

function renderApp() {
  return render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
}

/** The popup appears after a short quiet moment, so allow a few seconds. */
const findNudge = () =>
  screen.findByRole('dialog', { name: 'Protect your tasks 🛡️' }, { timeout: 4000 });

/** Waits long enough that the popup would have appeared, then checks it did not. */
async function expectNoNudge() {
  await screen.findByText("Hi Priya, let's make today count.");
  await new Promise((resolve) => setTimeout(resolve, 2000));
  expect(screen.queryByRole('dialog', { name: /Protect your tasks/ })).not.toBeInTheDocument();
}

describe('"Protect your tasks" popup', () => {
  it('asks people who have tasks, with the friendly text and three choices', async () => {
    await saveTasks([gym]);
    renderApp();
    const nudge = await findNudge();
    expect(nudge).toHaveTextContent(
      'Your tasks live only in this browser. Turn on auto-backup and FocusFlow will keep a copy in a file on your computer.',
    );
    expect(within(nudge).getByRole('button', { name: 'Turn on auto-backup' })).toHaveFocus();
    expect(within(nudge).getByRole('button', { name: 'Later' })).toBeInTheDocument();
    expect(within(nudge).getByRole('button', { name: "Don't ask again" })).toBeInTheDocument();
  });

  it('does not ask when there are no tasks', async () => {
    renderApp();
    await expectNoNudge();
  });

  it('never asks where auto-backup is impossible (Safari, Firefox, phones)', async () => {
    vi.mocked(files.canAutoBackupToFile).mockReturnValue(false);
    await saveTasks([gym]);
    renderApp();
    await expectNoNudge();
  });

  it('waits while another popup is open', async () => {
    await saveTasks([gym]);
    const user = userEvent.setup();
    renderApp();
    await user.click(await screen.findByRole('button', { name: 'Settings' }));
    await new Promise((resolve) => setTimeout(resolve, 2000));
    expect(screen.queryByRole('dialog', { name: /Protect your tasks/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(await findNudge()).toBeInTheDocument();
  }, 10_000);

  it('"Later" closes it and asks again after 7 days', async () => {
    await saveTasks([gym]);
    const user = userEvent.setup();
    const { unmount } = renderApp();
    await user.click(within(await findNudge()).getByRole('button', { name: 'Later' }));
    expect(screen.queryByRole('dialog', { name: /Protect your tasks/ })).not.toBeInTheDocument();
    expect((await getAutoBackupNudge()).laterUntil).toBe(NOW.getTime() + NUDGE_LATER_MS);

    unmount();
    vi.setSystemTime(new Date(2026, 11, 7, 9, 0)); // 8 days later
    renderApp();
    expect(await findNudge()).toBeInTheDocument();
  }, 10_000);

  it('"Don\'t ask again" never asks again', async () => {
    await saveTasks([gym]);
    const user = userEvent.setup();
    const { unmount } = renderApp();
    await user.click(within(await findNudge()).getByRole('button', { name: "Don't ask again" }));
    expect(await getAutoBackupNudge()).toEqual({ laterUntil: null, neverAsk: true });

    unmount();
    vi.setSystemTime(new Date(2027, 5, 1));
    renderApp();
    await expectNoNudge();
  }, 10_000);

  it('Cancel in the save window just closes it (like Later)', async () => {
    await saveTasks([gym]);
    const user = userEvent.setup();
    renderApp();
    const nudge = await findNudge();
    await user.click(within(nudge).getByRole('button', { name: 'Turn on auto-backup' }));
    expect(files.pickAutoBackupFile).toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: /Protect your tasks/ })).not.toBeInTheDocument();
    expect((await getAutoBackupNudge()).laterUntil).toBe(NOW.getTime() + NUDGE_LATER_MS);
  });

  it('choosing a file turns auto-backup on (and the popup does not come back)', async () => {
    vi.mocked(files.pickAutoBackupFile).mockResolvedValue({
      name: 'focusflow-autobackup.json',
    } as FileSystemFileHandle);
    await saveTasks([gym]);
    const user = userEvent.setup();
    renderApp();
    await user.click(
      within(await findNudge()).getByRole('button', { name: 'Turn on auto-backup' }),
    );
    expect(files.writeTextToFile).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByText(/saving to focusflow-autobackup.json/)).toBeInTheDocument();
  });

  describe('test mode (?today=)', () => {
    // Test mode keeps its own separate data, including the name.
    beforeEach(() => {
      localStorage.setItem(
        'focusflow-test:user',
        JSON.stringify({ name: 'Priya', onboardedAt: 1 }),
      );
    });

    it('does not ask on its own', async () => {
      window.history.pushState({}, '', '/?today=2026-12-10');
      await saveTasks([gym]);
      renderApp();
      await expectNoNudge();
    });

    it('asks once a real "Later" has run out, to test the 7-day rule', async () => {
      await saveAutoBackupNudge({ laterUntil: NOW.getTime() + NUDGE_LATER_MS, neverAsk: false });
      window.history.pushState({}, '', '/?today=2026-12-07'); // 8 days after "Later"
      await saveTasks([gym]); // into test-mode storage
      renderApp();
      const nudge = await findNudge();
      expect(within(nudge).getByRole('button', { name: 'Turn on auto-backup' })).toBeDisabled();
      expect(nudge).toHaveTextContent('Test mode');
    });
  });
});

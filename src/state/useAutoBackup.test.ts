// Auto-backup, with the browser's file features replaced by fakes (the test browser has none).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { saveTask } from '../storage';
import type { Task } from '../types';
import * as files from '../fileBackup';
import { AUTO_BACKUP_DELAY_MS, useAutoBackup } from './useAutoBackup';

vi.mock('../fileBackup', () => ({
  canAutoBackupToFile: vi.fn(() => true),
  pickAutoBackupFile: vi.fn(async () => ({ name: 'focusflow-autobackup.json' })),
  hasWritePermission: vi.fn(async () => true),
  writeTextToFile: vi.fn(async () => true),
}));

const write = vi.mocked(files.writeTextToFile);

const task = { id: 'a', title: 'Gym', priority: 'medium' } as Task;

beforeEach(() => {
  vi.useFakeTimers();
  write.mockClear();
  write.mockResolvedValue(true);
});

afterEach(() => {
  vi.useRealTimers();
});

async function turnedOn() {
  const onBackedUp = vi.fn(async () => {});
  const hook = renderHook(() => useAutoBackup(onBackedUp));
  await act(() => hook.result.current.turnOn());
  return { hook, onBackedUp };
}

describe('useAutoBackup', () => {
  it('writes the file straight away when turned on', async () => {
    const { hook, onBackedUp } = await turnedOn();
    expect(hook.result.current.status).toBe('on');
    expect(hook.result.current.fileName).toBe('focusflow-autobackup.json');
    expect(write).toHaveBeenCalledTimes(1);
    const written = JSON.parse(write.mock.calls[0]![1]);
    expect(written.app).toBe('focusflow');
    expect(onBackedUp).toHaveBeenCalledTimes(1); // updates "Last backup"
  });

  it('waits about 3 seconds after the last change, then writes once', async () => {
    await turnedOn();
    write.mockClear();
    await act(async () => {
      await saveTask(task);
      await vi.advanceTimersByTimeAsync(2000);
      await saveTask({ ...task, title: 'Gym class' }); // another change restarts the wait
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(write).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(AUTO_BACKUP_DELAY_MS));
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0]![1]).toContain('Gym class');
  });

  it('pauses quietly when the browser refuses, and Reconnect carries on', async () => {
    const { hook } = await turnedOn();
    write.mockResolvedValue(false); // e.g. permission lost after a restart
    await act(async () => {
      await saveTask(task);
      await vi.advanceTimersByTimeAsync(AUTO_BACKUP_DELAY_MS);
    });
    expect(hook.result.current.status).toBe('paused');

    write.mockResolvedValue(true);
    await act(() => hook.result.current.reconnect());
    expect(hook.result.current.status).toBe('on');
  });

  it('Turn off stops writing', async () => {
    const { hook } = await turnedOn();
    await act(() => hook.result.current.turnOff());
    expect(hook.result.current.status).toBe('off');
    write.mockClear();
    await act(async () => {
      await saveTask(task);
      await vi.advanceTimersByTimeAsync(AUTO_BACKUP_DELAY_MS * 2);
    });
    expect(write).not.toHaveBeenCalled();
  });

  it('is hidden in browsers that cannot do it', () => {
    vi.mocked(files.canAutoBackupToFile).mockReturnValueOnce(false);
    const { result } = renderHook(() => useAutoBackup(async () => {}));
    expect(result.current.status).toBe('unsupported');
  });
});

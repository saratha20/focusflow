import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  StorageError,
  getSettings,
  getUser,
  initStorage,
  saveSettings,
  saveUser,
} from './storage';

describe('settings', () => {
  it('returns defaults on first visit', async () => {
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('saves and loads settings', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, focusMode: 'personal', volume: 0.3 });
    const loaded = await getSettings();
    expect(loaded.focusMode).toBe('personal');
    expect(loaded.volume).toBe(0.3);
  });

  it('fills in defaults for settings added in newer versions', async () => {
    localStorage.setItem('focusflow:settings', JSON.stringify({ volume: 0.2 }));
    const loaded = await getSettings();
    expect(loaded.volume).toBe(0.2);
    expect(loaded.soundTheme).toBe(DEFAULT_SETTINGS.soundTheme);
  });

  it('falls back to defaults if saved data is damaged', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('focusflow:settings', '{not json');
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('user', () => {
  it('is null on first visit', async () => {
    expect(await getUser()).toBeNull();
  });

  it('saves and loads the user', async () => {
    await saveUser({ name: 'Priya', onboardedAt: 1000 });
    expect(await getUser()).toEqual({ name: 'Priya', onboardedAt: 1000 });
  });

  it('treats a user with an empty name as not set up', async () => {
    localStorage.setItem('focusflow:user', JSON.stringify({ name: '  ', onboardedAt: 1 }));
    expect(await getUser()).toBeNull();
  });
});

describe('initStorage', () => {
  it('records the data version', async () => {
    await initStorage();
    expect(localStorage.getItem('focusflow:schemaVersion')).toBe(String(SCHEMA_VERSION));
  });
});

describe('when storage is full', () => {
  it('throws a friendly StorageError', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    await expect(saveUser({ name: 'Priya', onboardedAt: 1 })).rejects.toBeInstanceOf(StorageError);
    spy.mockRestore();
  });
});

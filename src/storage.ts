// THE ONLY FILE THAT SAVES OR LOADS APP DATA.
//
// Today it uses the browser's localStorage. Every function is `async` (returns a Promise)
// even though localStorage is instant — that way, when we switch to a real database
// (e.g. Supabase), we only rewrite the inside of these functions and nothing else changes.
//
// Sprint 0: settings + user. Tasks, habits, sessions etc. are added in later sprints.
import type { Settings, User } from './types';

const PREFIX = 'focusflow:';
const KEYS = {
  schemaVersion: `${PREFIX}schemaVersion`,
  settings: `${PREFIX}settings`,
  user: `${PREFIX}user`,
} as const;

/** Bump this when the shape of saved data changes, and add a migration below. */
export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  soundOn: true,
  volume: 0.7,
  soundTheme: 'arcade',
  focusMode: 'official',
  timelineStartHour: 6,
  timelineEndHour: 24,
};

/** Thrown when the browser refuses to save (usually because storage is full). */
export class StorageError extends Error {}

// ---------------------------------------------------------------------------
// Private helpers: the only places that touch localStorage directly.
// ---------------------------------------------------------------------------

function readKey<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    // Damaged data (e.g. edited by hand) — use the fallback instead of crashing the app.
    console.warn(`FocusFlow: could not read "${key}", using default value.`);
    return fallback;
  }
}

function writeKey(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new StorageError(
      'Your browser storage is full, so this change could not be saved. ' +
        'Export a backup and delete old data to free up space.',
    );
  }
}

// ---------------------------------------------------------------------------
// Start-up
// ---------------------------------------------------------------------------

/**
 * Call once when the app starts. Records the data version and, in future versions,
 * upgrades older saved data to the new shape ("migrations").
 */
export async function initStorage(): Promise<void> {
  const saved = readKey<number | null>(KEYS.schemaVersion, null);
  if (saved === SCHEMA_VERSION) return;
  // Future example: if (saved === 1) migrateV1toV2();
  writeKey(KEYS.schemaVersion, SCHEMA_VERSION);
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** Returns saved settings, filling in defaults for anything missing. */
export async function getSettings(): Promise<Settings> {
  const saved = readKey<Partial<Settings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: Settings): Promise<void> {
  writeKey(KEYS.settings, settings);
}

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

/** Returns the user, or null on the very first visit (the app then shows the welcome screen). */
export async function getUser(): Promise<User | null> {
  const user = readKey<User | null>(KEYS.user, null);
  return user && typeof user.name === 'string' && user.name.trim() ? user : null;
}

export async function saveUser(user: User): Promise<void> {
  writeKey(KEYS.user, user);
}

// Browser file helpers for backups: download a file, read a chosen file, and the
// Chrome/Edge "File System Access" feature that lets the app keep writing to one file.
// This file never decides WHAT is saved — the backup text always comes from storage.ts.
import { AUTO_BACKUP_FILE_NAME } from './logic/backup';

// The File System Access functions aren't in TypeScript's built-in list yet, so we describe
// the few parts we use here.
type Permission = 'granted' | 'denied' | 'prompt';
interface PermissionHandle {
  queryPermission(options: { mode: 'readwrite' }): Promise<Permission>;
  requestPermission(options: { mode: 'readwrite' }): Promise<Permission>;
}
interface SavePickerWindow {
  showSaveFilePicker(options: {
    suggestedName: string;
    types: { description: string; accept: Record<string, string[]> }[];
  }): Promise<FileSystemFileHandle>;
}

/**
 * True only in browsers that can keep writing to a chosen file (Chrome and Edge on a computer).
 * Safari, Firefox and phones return false, so the auto-backup option is hidden there.
 */
export function canAutoBackupToFile(): boolean {
  if (typeof window === 'undefined' || !('showSaveFilePicker' in window)) return false;
  // Phones/tablets: Chrome on Android has no real "save to a folder" picker.
  return !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
}

/** Makes the browser download `text` as a file called `fileName`. */
export function downloadTextFile(text: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before freeing the memory.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Reads a file the user picked with <input type="file">. */
export function readTextFile(file: Blob): Promise<string> {
  // FileReader works in every browser (older Safari has no file.text()).
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

/**
 * Opens the "Save as" window so the user picks where the auto-backup file goes.
 * Returns null if they press Cancel.
 */
export async function pickAutoBackupFile(): Promise<FileSystemFileHandle | null> {
  try {
    return await (window as unknown as SavePickerWindow).showSaveFilePicker({
      suggestedName: AUTO_BACKUP_FILE_NAME,
      types: [{ description: 'FocusFlow backup', accept: { 'application/json': ['.json'] } }],
    });
  } catch {
    return null; // Cancel (or the browser refused) — nothing to do.
  }
}

/**
 * Do we (still) have permission to write to the file? With `ask: true` the browser may show
 * a small "Allow" question — that only works right after a click (browsers require it).
 */
export async function hasWritePermission(
  handle: FileSystemFileHandle,
  ask: boolean,
): Promise<boolean> {
  try {
    const h = handle as unknown as PermissionHandle;
    if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    return ask && (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
  } catch {
    return false;
  }
}

/** Replaces the file's contents with `text`. Returns false (never throws) if it failed. */
export async function writeTextToFile(
  handle: FileSystemFileHandle,
  text: string,
): Promise<boolean> {
  try {
    const writable = await handle.createWritable();
    await writable.write(text);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

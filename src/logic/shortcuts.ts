// Keyboard shortcuts. Kept separate from components so the rules can be unit-tested.

/** The parts of a keyboard event we look at (a real KeyboardEvent fits this shape). */
export interface KeyPress {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  target: EventTarget | null;
}

/** True when the user is typing somewhere, so a letter key must NOT trigger a shortcut. */
function isTypingIn(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Pressing N (on its own) opens "Add to pool" — unless typing or a popup is already open. */
export function isAddTaskShortcut(event: KeyPress, popupOpen: boolean): boolean {
  if (popupOpen) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.key !== 'n' && event.key !== 'N') return false;
  return !isTypingIn(event.target);
}

// The list of open popups (every popup in the app uses <Modal>), oldest first.
// Modal uses it so only the top popup reacts to Esc/Tab; other parts can ask
// "is any popup open?" (e.g. the "Protect your tasks" popup waits until none are).
import { useSyncExternalStore } from 'react';

const stack: HTMLElement[] = [];
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

export function addOpenModal(box: HTMLElement): void {
  stack.push(box);
  changed();
}

export function removeOpenModal(box: HTMLElement): void {
  const index = stack.indexOf(box);
  if (index >= 0) stack.splice(index, 1);
  changed();
}

/** True if `box` is the popup on top. */
export function isTopModal(box: HTMLElement): boolean {
  return stack[stack.length - 1] === box;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How many popups are open right now (updates the component when it changes). */
export function useOpenModalCount(): number {
  return useSyncExternalStore(subscribe, () => stack.length);
}

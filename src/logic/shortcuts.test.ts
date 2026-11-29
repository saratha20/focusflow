import { describe, expect, it } from 'vitest';
import { isAddTaskShortcut, type KeyPress } from './shortcuts';

const press = (overrides: Partial<KeyPress> = {}): KeyPress => ({
  key: 'n',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  target: document.body,
  ...overrides,
});

describe('isAddTaskShortcut', () => {
  it('opens on n or N', () => {
    expect(isAddTaskShortcut(press(), false)).toBe(true);
    expect(isAddTaskShortcut(press({ key: 'N' }), false)).toBe(true);
  });
  it('ignores other keys and Ctrl/Cmd/Alt combinations (e.g. Ctrl+N = new window)', () => {
    expect(isAddTaskShortcut(press({ key: 'm' }), false)).toBe(false);
    expect(isAddTaskShortcut(press({ ctrlKey: true }), false)).toBe(false);
    expect(isAddTaskShortcut(press({ metaKey: true }), false)).toBe(false);
    expect(isAddTaskShortcut(press({ altKey: true }), false)).toBe(false);
  });
  it('ignores N while typing in a text box', () => {
    expect(isAddTaskShortcut(press({ target: document.createElement('input') }), false)).toBe(
      false,
    );
    expect(isAddTaskShortcut(press({ target: document.createElement('textarea') }), false)).toBe(
      false,
    );
  });
  it('ignores N while a popup is open', () => {
    expect(isAddTaskShortcut(press(), true)).toBe(false);
  });
});

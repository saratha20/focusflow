// Sticky-note colours for tasks (DESIGN.md decision 77).
// A task saves only the colour's NAME (e.g. "lemon"). The actual shade comes from tokens.css
// (--task-lemon, --task-lemon-label), which has a Pastel and a Vibrant value for each name.
import type { TaskColor } from '../types';

/** The 8 sticky-note colours, in the order the colour picker shows them. */
export const TASK_COLORS: readonly TaskColor[] = [
  'lemon',
  'peach',
  'pink',
  'rose',
  'lavender',
  'mint',
  'teal',
  'sky',
];

/** Names read out by screen readers (and shown on hover) in the colour picker. */
export const TASK_COLOR_NAMES: Record<TaskColor, string> = {
  lemon: 'Lemon',
  peach: 'Peach',
  pink: 'Pink',
  rose: 'Rose',
  lavender: 'Lavender',
  mint: 'Mint',
  teal: 'Teal',
  sky: 'Sky',
};

export function isTaskColor(value: unknown): value is TaskColor {
  return TASK_COLORS.includes(value as TaskColor);
}

/**
 * Before version 4, tasks saved their colour as two hex values ({ bg, label }).
 * Each old background maps to the matching new name. The darker "Blue" was removed so blues
 * don't dominate: it becomes Sky. Violet is now Lavender and Green is now Mint.
 */
const OLD_HEX_TO_NAME: Record<string, TaskColor> = {
  '#ccfbf1': 'teal',
  '#e0f2fe': 'sky',
  '#fce7f3': 'pink',
  '#dbeafe': 'sky', // old "Blue"
  '#ede9fe': 'lavender', // old "Violet"
  '#ffe4e6': 'rose',
  '#dcfce7': 'mint', // old "Green"
};

/** Same mapping by the old label (stripe) colour, in case only that one matches. */
const OLD_LABEL_TO_NAME: Record<string, TaskColor> = {
  '#0d9488': 'teal',
  '#0284c7': 'sky',
  '#db2777': 'pink',
  '#2563eb': 'sky',
  '#7c3aed': 'lavender',
  '#e11d48': 'rose',
  '#16a34a': 'mint',
};

/** Colour for anything we can't recognise (e.g. a hand-edited backup). */
export const FALLBACK_TASK_COLOR: TaskColor = 'lemon';

/**
 * Turns whatever is saved in a task's `color` into a colour name: a name stays as it is,
 * an old { bg, label } pair becomes its matching name, anything else becomes Lemon.
 */
export function toTaskColor(saved: unknown): TaskColor {
  if (isTaskColor(saved)) return saved;
  if (saved && typeof saved === 'object') {
    const { bg, label } = saved as { bg?: unknown; label?: unknown };
    const byBg = typeof bg === 'string' ? OLD_HEX_TO_NAME[bg.toLowerCase()] : undefined;
    const byLabel = typeof label === 'string' ? OLD_LABEL_TO_NAME[label.toLowerCase()] : undefined;
    return byBg ?? byLabel ?? FALLBACK_TASK_COLOR;
  }
  return FALLBACK_TASK_COLOR;
}

/**
 * Picks a random colour that is not used by any of the `neighbours` (e.g. the card above).
 * `random` is Math.random by default; tests pass a fixed function to get a predictable result.
 */
export function pickColor(neighbours: TaskColor[], random: () => number = Math.random): TaskColor {
  const allowed = TASK_COLORS.filter((c) => !neighbours.includes(c));
  const choices = allowed.length > 0 ? allowed : TASK_COLORS;
  const index = Math.min(Math.floor(random() * choices.length), choices.length - 1);
  return choices[index]!;
}

// Task priority: High, Medium (default) or Low.
import type { Priority } from '../types';

export const PRIORITIES: readonly Priority[] = ['high', 'medium', 'low'];

export const PRIORITY_NAMES: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

/** Sorting helper: High = 0 comes first, then Medium = 1, then Low = 2. */
export const priorityRank = (p: Priority): number => PRIORITIES.indexOf(p);

/** Words in a task name that mean "do this first". */
const HIGH_PRIORITY_WORDS = ['urgent', 'urgently', 'asap', 'important', 'critical'];

export interface PriorityGuess {
  priority: Priority;
  /** The word that made us choose High (shown as a hint), or null. */
  word: string | null;
}

/** Pre-selects High when the name contains a word like "urgent", otherwise Medium. */
export function detectPriority(title: string): PriorityGuess {
  const words = title.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  const word = words.find((w) => HIGH_PRIORITY_WORDS.includes(w)) ?? null;
  return { priority: word ? 'high' : 'medium', word };
}

// Decides whether a task is Personal or Official from the words in its name.
// Kept in its own file so it can be upgraded to AI later (requirements section 2).
//
// How it works:
// 1. Split the task name into words, drop filler words ("the", "to", …).
// 2. Built-in keywords count 2 points for their side ("meeting" → Official).
// 3. Words the app has LEARNED from the user's past answers count 1 point for the side
//    the user chose most often for that word.
// 4. Ask the user when: nothing matched, built-in keywords from BOTH sides matched,
//    or the two sides have equal points.
import type { Category, ClassifierMemory } from './types';

const BUILT_IN_KEYWORDS: Record<Category, string[]> = {
  official: [
    'meeting',
    'report',
    'client',
    'email',
    'presentation',
    'invoice',
    'review',
    'deadline',
    'boss',
    'office',
  ],
  personal: [
    'gym',
    'mom',
    'dad',
    'groceries',
    'grocery',
    'doctor',
    'birthday',
    'bills',
    'bill',
    'family',
    'home',
    'shopping',
  ],
};

const BUILT_IN_POINTS = 2;
const LEARNED_POINTS = 1;

/** Common words that say nothing about the category. */
const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'about',
  'into',
  'onto',
  'this',
  'that',
  'these',
  'those',
  'some',
  'any',
  'all',
  'our',
  'your',
  'my',
  'his',
  'her',
  'their',
  'its',
  'are',
  'was',
  'were',
  'will',
  'can',
  'get',
  'got',
  'out',
  'off',
  'up',
  'down',
  'over',
  'new',
  'today',
  'tomorrow',
  'week',
  'next',
  'last',
  'before',
  'after',
  'call',
  'do',
  'make',
  'send',
  'buy',
  'pay',
  'check',
  'finish',
  'start',
  'prepare',
  'write',
  'update',
  'reply',
]);

export interface Classification {
  /** Best guess, or null when there is no evidence at all. */
  category: Category | null;
  /** true = use it without asking; false = ask the user "Personal or Official?". */
  confident: boolean;
}

/** Simple "stemming": treat "meetings" like "meeting" and "emails" like "email". */
function singular(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/** The meaningful words in a task name, lowercase and singular, without duplicates. */
export function meaningfulWords(title: string): string[] {
  const words = title
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u) // split on anything that isn't a letter or number
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .map(singular);
  return [...new Set(words)];
}

function builtInCategory(word: string): Category | null {
  if (BUILT_IN_KEYWORDS.official.includes(word)) return 'official';
  if (BUILT_IN_KEYWORDS.personal.includes(word)) return 'personal';
  return null;
}

export function classify(title: string, memory: ClassifierMemory): Classification {
  const points: Record<Category, number> = { personal: 0, official: 0 };
  const builtInSides = new Set<Category>();

  for (const word of meaningfulWords(title)) {
    const builtIn = builtInCategory(word);
    if (builtIn) {
      points[builtIn] += BUILT_IN_POINTS;
      builtInSides.add(builtIn);
      continue;
    }
    const learned = memory[word];
    if (learned && learned.personal !== learned.official) {
      points[learned.personal > learned.official ? 'personal' : 'official'] += LEARNED_POINTS;
    }
  }

  const { personal, official } = points;
  if (personal === 0 && official === 0) return { category: null, confident: false };
  const best: Category = personal >= official ? 'personal' : 'official';
  if (builtInSides.size === 2 || personal === official) return { category: best, confident: false };
  return { category: best, confident: true };
}

/**
 * Remembers the user's choice: every meaningful word in the title gets one more vote for
 * the chosen category. Returns a NEW memory object (the old one is not changed).
 */
export function learn(
  title: string,
  category: Category,
  memory: ClassifierMemory,
): ClassifierMemory {
  const next: ClassifierMemory = { ...memory };
  for (const word of meaningfulWords(title)) {
    if (builtInCategory(word)) continue; // built-in words are already known
    const counts = next[word] ?? { personal: 0, official: 0 };
    next[word] = { ...counts, [category]: counts[category] + 1 };
  }
  return next;
}

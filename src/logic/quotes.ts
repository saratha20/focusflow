// The motivational message shown under the greeting on the Today screen.
// One quote per calendar day: everyone sees the same quote all day, and a new one tomorrow.
import type { LocalDate } from '../types';
import { daysBetween } from './dates';

export interface Quote {
  text: string;
  /** Who said it, or null for our own little pep talks. */
  author: string | null;
}

/** Built-in list. Short, upbeat and about getting things done (or resting well). */
export const QUOTES: readonly Quote[] = [
  { text: 'Well begun is half done.', author: 'Aristotle' },
  { text: 'It always seems impossible until it’s done.', author: 'Nelson Mandela' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Small deeds done are better than great deeds planned.', author: 'Peter Marshall' },
  { text: 'Act as if what you do makes a difference. It does.', author: 'William James' },
  { text: 'Little by little, one travels far.', author: 'Proverb' },
  { text: 'Energy and persistence conquer all things.', author: 'Benjamin Franklin' },
  {
    text: 'It does not matter how slowly you go as long as you do not stop.',
    author: 'Confucius',
  },
  { text: 'What we fear doing most is usually what we most need to do.', author: 'Tim Ferriss' },
  {
    text: 'You don’t have to see the whole staircase, just take the first step.',
    author: 'Martin Luther King Jr.',
  },
  { text: 'Quality is not an act, it is a habit.', author: 'Will Durant' },
  { text: 'Well done is better than well said.', author: 'Benjamin Franklin' },
  { text: 'Start where you are. Use what you have. Do what you can.', author: 'Arthur Ashe' },
  { text: 'Focus on being productive instead of busy.', author: 'Tim Ferriss' },
  { text: 'The way to get started is to quit talking and begin doing.', author: 'Walt Disney' },
  {
    text: 'Great things are done by a series of small things brought together.',
    author: 'Vincent van Gogh',
  },
  { text: 'Nothing will work unless you do.', author: 'Maya Angelou' },
  { text: 'Done is better than perfect.', author: null },
  { text: 'One task at a time. You’ve got this.', author: null },
  { text: 'Progress, not perfection.', author: null },
  { text: 'A little progress each day adds up to big results.', author: null },
  { text: 'Rest is part of the work, too. Take your breaks.', author: null },
  { text: 'Do the hardest thing first, then enjoy the rest of your day.', author: null },
  { text: 'You don’t need more time, just a clear next step.', author: null },
  { text: 'Every finished task is a small win. Collect them!', author: null },
  { text: 'Be proud of how far you’ve come, and keep going.', author: null },
  { text: 'Today is a fresh page. Write something good on it.', author: null },
  { text: 'Slow progress is still progress.', author: null },
  { text: 'Start small. Start now.', author: null },
  { text: 'Your future self will thank you for the work you do today.', author: null },
];

/**
 * The quote for a calendar day. It counts the days since 1 Jan 1970 and steps through the list,
 * so the quote changes every day and comes back round after QUOTES.length days.
 */
export function quoteForDate(day: LocalDate, quotes: readonly Quote[] = QUOTES): Quote {
  const dayNumber = daysBetween('1970-01-01', day);
  // "% length" can be negative for days before 1970, so wrap it back to 0..length-1.
  const index = ((dayNumber % quotes.length) + quotes.length) % quotes.length;
  return quotes[index]!;
}

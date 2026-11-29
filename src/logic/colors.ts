// Card colours. Each new task gets a pleasant colour that differs from the card above it.
// These hex values are DATA saved on each task (not page styling), so they live here
// instead of tokens.css. They come straight from the mockup.
import type { CardColor } from '../types';

export const CARD_PALETTE: readonly CardColor[] = [
  { bg: '#CCFBF1', label: '#0D9488' }, // teal
  { bg: '#E0F2FE', label: '#0284C7' }, // sky
  { bg: '#FCE7F3', label: '#DB2777' }, // pink
  { bg: '#DBEAFE', label: '#2563EB' }, // blue
  { bg: '#EDE9FE', label: '#7C3AED' }, // violet
  { bg: '#FFE4E6', label: '#E11D48' }, // rose
  { bg: '#DCFCE7', label: '#16A34A' }, // green
];

/** Names for each palette colour (same order), read out by screen readers in the colour picker. */
export const CARD_COLOR_NAMES = ['Teal', 'Sky', 'Pink', 'Blue', 'Violet', 'Rose', 'Green'] as const;

export function sameColor(a: CardColor, b: CardColor): boolean {
  return a.bg.toLowerCase() === b.bg.toLowerCase();
}

/**
 * Picks a random palette colour that is not used by any of the `neighbours`.
 * `random` is Math.random by default; tests pass a fixed function to get a predictable result.
 */
export function pickColor(neighbours: CardColor[], random: () => number = Math.random): CardColor {
  const allowed = CARD_PALETTE.filter((c) => !neighbours.some((n) => sameColor(c, n)));
  const choices = allowed.length > 0 ? allowed : CARD_PALETTE;
  const index = Math.min(Math.floor(random() * choices.length), choices.length - 1);
  return choices[index]!;
}

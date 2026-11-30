// The little drawing in the corner of the Today board changes every day (like the quote):
// same day = same picture, the next day = the next one. Uses the app's date, so a ?today=
// test link shows that day's picture.
import type { LocalDate } from '../types';
import { daysBetween } from './dates';

export const PLANTS = [
  'tulip',
  'succulent',
  'sunflower',
  'fern',
  'cactus',
  'daisy',
  'lavender',
] as const;

export type Plant = (typeof PLANTS)[number];

/** Today's plant: goes through all 7 in turn, one per day. */
export function plantForDate(day: LocalDate): Plant {
  const dayNumber = daysBetween('1970-01-01', day);
  // "% 7" can be negative for days before 1970, so wrap it back to 0..6.
  const index = ((dayNumber % PLANTS.length) + PLANTS.length) % PLANTS.length;
  return PLANTS[index]!;
}

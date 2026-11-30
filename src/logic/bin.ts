// Rules for "Recently deleted" (no React, no storage): how long tasks stay in the bin,
// and the "Deleted 2 days ago" / "Deletes in 28 days" wording.
import type { DeletedTask, Id, LocalDate } from '../types';
import { daysBetween, toLocalDate } from './dates';

/** Deleted tasks can be restored for this many days. */
export const BIN_DAYS = 30;

/** Whole calendar days since the task was deleted (0 = today). */
export function daysInBin(item: DeletedTask, today: LocalDate): number {
  return Math.max(0, daysBetween(toLocalDate(new Date(item.deletedAt)), today));
}

/** Days left before it is removed for good (at least 1 while it is still in the bin). */
export function daysLeftInBin(item: DeletedTask, today: LocalDate): number {
  return Math.max(1, BIN_DAYS - daysInBin(item, today));
}

/** Ids of tasks that have been in the bin for 30 days or more (removed when the app opens). */
export function expiredBinIds(bin: DeletedTask[], today: LocalDate): Id[] {
  return bin.filter((item) => daysInBin(item, today) >= BIN_DAYS).map((item) => item.task.id);
}

/** Newest deletion first. */
export function sortBin(bin: DeletedTask[]): DeletedTask[] {
  return [...bin].sort((a, b) => b.deletedAt - a.deletedAt);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "Deleted today" · "Deleted yesterday" · "Deleted 2 days ago" */
export function deletedAgoText(item: DeletedTask, today: LocalDate): string {
  const days = daysInBin(item, today);
  if (days === 0) return 'Deleted today';
  if (days === 1) return 'Deleted yesterday';
  return `Deleted ${days} days ago`;
}

/** "Deletes in 28 days" · "Deletes tomorrow" */
export function deletesInText(item: DeletedTask, today: LocalDate): string {
  const left = daysLeftInBin(item, today);
  return left === 1 ? 'Deletes tomorrow' : `Deletes in ${plural(left, 'day')}`;
}

import { formatLongDate } from '../../logic/dates';
import type { LocalDate } from '../../types';
import styles from './DayHeading.module.css';

/** "SUNDAY, 29 NOVEMBER" and the big heading. (The daily motivational quote arrives in Sprint 4.) */
export function DayHeading({ today, userName }: { today: LocalDate; userName: string }) {
  return (
    <div>
      <p className={styles.date}>{formatLongDate(today)}</p>
      <h1 className={styles.heading}>Hi {userName}, let's make today count.</h1>
    </div>
  );
}

import { formatLongDate } from '../../logic/dates';
import { quoteForDate } from '../../logic/quotes';
import type { LocalDate } from '../../types';
import styles from './DayHeading.module.css';

/** "SUNDAY, 29 NOVEMBER", the big greeting, and today's motivational quote. */
export function DayHeading({ today, userName }: { today: LocalDate; userName: string }) {
  const quote = quoteForDate(today);
  return (
    <div className={styles.wrap}>
      <p className={styles.date}>{formatLongDate(today)}</p>
      <h1 className={styles.heading}>Hi {userName}, let's make today count.</h1>
      <figure className={styles.quote} aria-label="Today's motivation">
        <blockquote className={styles.text}>“{quote.text}”</blockquote>
        {quote.author && <figcaption className={styles.author}>— {quote.author}</figcaption>}
      </figure>
    </div>
  );
}

import { formatLongDate } from '../../logic/dates';
import { quoteForDate } from '../../logic/quotes';
import type { LocalDate } from '../../types';
import styles from './DayHeading.module.css';

/** "MONDAY, 30 NOVEMBER", the greeting, and today's quote on one small line under it. */
export function DayHeading({ today, userName }: { today: LocalDate; userName: string }) {
  const quote = quoteForDate(today);
  const fullQuote = `“${quote.text}”${quote.author ? ` — ${quote.author}` : ''}`;
  return (
    <div className={styles.wrap}>
      <p className={styles.date}>{formatLongDate(today)}</p>
      <h1 className={styles.heading}>Hi {userName}, let's make today count.</h1>
      {/* title: a long quote is cut with "…" on laptops; hovering shows all of it. */}
      <figure className={styles.quote} aria-label="Today's motivation" title={fullQuote}>
        <blockquote className={styles.text}>“{quote.text}”</blockquote>
        {quote.author && <figcaption className={styles.author}>— {quote.author}</figcaption>}
      </figure>
    </div>
  );
}

import { quoteForDate } from '../../logic/quotes';
import type { LocalDate } from '../../types';
import styles from './DayHeading.module.css';

/**
 * The greeting "Hi Sara 👋" and today's quote on one small line under it.
 * (The date now sits in the "Today · 30 Nov" header tab, see NavTabs.)
 */
export function DayHeading({ today, userName }: { today: LocalDate; userName: string }) {
  const quote = quoteForDate(today);
  const fullQuote = `“${quote.text}”${quote.author ? ` — ${quote.author}` : ''}`;
  return (
    <div className={styles.wrap}>
      <h1 className={styles.heading}>Hi {userName} 👋</h1>
      {/* title: a long quote is cut with "…" on laptops; hovering shows all of it. */}
      <figure className={styles.quote} aria-label="Today's motivation" title={fullQuote}>
        <blockquote className={styles.text}>“{quote.text}”</blockquote>
        {quote.author && <figcaption className={styles.author}>— {quote.author}</figcaption>}
      </figure>
    </div>
  );
}

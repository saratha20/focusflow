import { quoteForDate } from '../../logic/quotes';
import { useAppData } from '../../state/useAppData';
import styles from './HeaderQuote.module.css';

/**
 * Today's motivational quote in a handwritten font, centred in the header's free space.
 * Up to 2 lines; a longer quote ends in "…" and the full quote shows on hover. Hidden when the
 * header is narrower than 1200px (and on phones). It changes every day (quoteForDate).
 */
export function HeaderQuote() {
  const { today } = useAppData();
  const quote = quoteForDate(today);
  const full = `“${quote.text}”${quote.author ? ` — ${quote.author}` : ''}`;
  return (
    <p className={styles.quote} title={full}>
      {full}
    </p>
  );
}

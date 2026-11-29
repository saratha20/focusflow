import { formatLongDate, isPretendDateActive, todayLocal } from '../../logic/dates';
import styles from './PretendDateBanner.module.css';

/**
 * Yellow strip shown only when a test link uses ?today=… so it's obvious the date is fake.
 * Test mode saves into separate storage, so real tasks are never moved by pretend dates.
 */
export function PretendDateBanner() {
  if (!isPretendDateActive()) return null;
  return (
    <div className={styles.banner} role="status">
      🧪 Test mode: pretending today is <strong>{formatLongDate(todayLocal())}</strong>. Test mode
      keeps its own separate tasks. <a href={window.location.pathname}>Back to the real date</a>
    </div>
  );
}

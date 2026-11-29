import { formatLongDate, todayLocal } from '../../logic/dates';
import { ComingSoon } from '../common/ComingSoon';
import styles from './TodayPage.module.css';

/** The Today tab. Sprint 0: date + greeting only; the board arrives in Sprints 1–2. */
export function TodayPage({ userName }: { userName: string }) {
  return (
    <>
      <section>
        <p className={styles.date}>{formatLongDate(todayLocal())}</p>
        <h1 className={styles.heading}>Hi {userName}, let's make today count.</h1>
      </section>
      <ComingSoon title="Your Personal and Official lists" sprint="Sprints 1–2">
        This is where your tasks will appear, in two columns side by side, with a focus timer above
        them.
      </ComingSoon>
    </>
  );
}

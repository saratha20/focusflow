// The big "All done for today!" screen, shown when the last task on today's board is completed.
// It replaces the normal "Task complete!" popup for that task (so there's only one popup).
// (The victory fanfare is played by whoever opens it, straight after the user's click.)
import { useEffect } from 'react';
import { quoteForDate } from '../../logic/quotes';
import { formatDuration } from '../../logic/timer';
import { useAppData } from '../../state/useAppData';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { fireConfetti } from './confetti';
import { MuteButton } from './MuteButton';
import styles from './AllDoneScreen.module.css';

interface Props {
  /** The task that was just finished (the last one of the day). */
  title: string;
  /** Total time spent on that task (all sessions). 0 = it was never timed. */
  totalMs: number;
  /** How many tasks were completed today, including this one. */
  tasksDone: number;
  /** Focused time today, all tasks together. */
  focusedMs: number;
  userName: string;
  onUndo: () => void;
  onClose: () => void;
}

export function AllDoneScreen(props: Props) {
  const { title, totalMs, tasksDone, focusedMs, userName, onUndo, onClose } = props;
  // Today's motivational quote lives here now (it used to be on the Today screen).
  const quote = quoteForDate(useAppData().today);

  useEffect(() => {
    // Three bursts, a little apart, for an extra-big party.
    fireConfetti();
    const second = window.setTimeout(fireConfetti, 700);
    const third = window.setTimeout(fireConfetti, 1400);
    return () => {
      window.clearTimeout(second);
      window.clearTimeout(third);
    };
  }, []);

  return (
    <Modal title="All done for today!" variant="full" onClose={onClose}>
      <div className={styles.page}>
        <div className={styles.trophy} aria-hidden="true">
          🏆
        </div>
        <p className={styles.lead}>
          {userName ? `Amazing work, ${userName}!` : 'Amazing work!'} Every task on today's list is
          finished.
        </p>
        <p className={styles.last}>
          Last one: <strong>'{title}'</strong>
          {totalMs >= 1000 && <> in {formatDuration(totalMs)}</>}
        </p>

        <ul className={styles.stats} aria-label="Today in numbers">
          <li className={styles.stat}>
            <span className={styles.number}>{tasksDone}</span>
            <span className={styles.label}>{tasksDone === 1 ? 'task done' : 'tasks done'}</span>
          </li>
          <li className={styles.stat}>
            <span className={`${styles.number} ${styles.mono}`}>{focusedLabel(focusedMs)}</span>
            <span className={styles.label}>focused today</span>
          </li>
        </ul>

        <figure className={styles.quote} aria-label="Today's motivation">
          <blockquote className={styles.quoteText}>“{quote.text}”</blockquote>
          {quote.author && <figcaption className={styles.author}>— {quote.author}</figcaption>}
        </figure>

        <p className={styles.rest}>Time to relax — you've earned it. 🌙</p>

        <div className={styles.actions}>
          <MuteButton />
          <Button onClick={onUndo}>Undo</Button>
          <Button variant="primary" onClick={onClose} data-autofocus>
            See you tomorrow
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/** "1 h 5 min", "Under 1 min" for a few seconds, or "—" when nothing was timed today. */
function focusedLabel(ms: number): string {
  if (ms >= 60_000) return formatDuration(ms);
  return ms > 0 ? 'Under 1 min' : '—';
}

// The game-style "You did it!" popup: confetti, a happy message, a mute button and Undo.
// (The "level up" sound is played by whoever opens it, straight after the user's click.)
import { useEffect } from 'react';
import { formatDuration } from '../../logic/timer';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { fireConfetti } from './confetti';
import { MuteButton } from './MuteButton';
import styles from './CelebrationPopup.module.css';

interface Props {
  title: string;
  /** Total time spent on the task (all sessions, all days). 0 = it was never timed. */
  totalMs: number;
  userName: string;
  onUndo: () => void;
  onClose: () => void;
}

export function CelebrationPopup({ title, totalMs, userName, onUndo, onClose }: Props) {
  useEffect(() => {
    fireConfetti();
  }, []);

  return (
    <Modal title="Task complete!" onClose={onClose}>
      <div className={styles.box}>
        <div className={styles.burst} aria-hidden="true">
          🎉
        </div>
        <p className={styles.message}>
          You completed <strong>'{title}'</strong>
          {totalMs >= 1000 && (
            <>
              {' '}
              in <strong className={styles.time}>{formatDuration(totalMs)}</strong>
            </>
          )}
          !
        </p>
        {userName && <p className={styles.cheer}>Great job, {userName}!</p>}
        <div className={styles.actions}>
          <MuteButton />
          <Button onClick={onUndo}>Undo</Button>
          <Button variant="primary" onClick={onClose} data-autofocus>
            Keep going
          </Button>
        </div>
      </div>
    </Modal>
  );
}

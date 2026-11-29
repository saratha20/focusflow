// The game-style "You did it!" popup: confetti, a happy message, a mute button and Undo.
// (The "level up" sound is played by whoever opens it, straight after the user's click.)
import { useEffect } from 'react';
import { formatDuration } from '../../logic/timer';
import { useAppData } from '../../state/useAppData';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { fireConfetti } from './confetti';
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
  const { settings, updateSettings } = useAppData();

  useEffect(() => {
    fireConfetti();
  }, []);

  const muted = !settings.soundOn;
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
          <button
            type="button"
            className={styles.mute}
            aria-pressed={muted}
            aria-label={muted ? 'Sounds are off. Turn sounds on' : 'Mute sounds'}
            title={muted ? 'Turn sounds on' : 'Mute sounds'}
            onClick={() => updateSettings({ soundOn: muted })}
          >
            {muted ? <SpeakerOff /> : <SpeakerOn />}
          </button>
          <Button onClick={onUndo}>Undo</Button>
          <Button variant="primary" onClick={onClose} data-autofocus>
            Keep going
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function SpeakerOn() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

function SpeakerOff() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="m22 9-6 6M16 9l6 6" />
    </svg>
  );
}

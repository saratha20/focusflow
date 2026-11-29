// The Today tab: date and greeting, the mode toggle, the backup reminder (when due),
// the timer bar and the Personal/Official board.
import { useAppData } from '../../state/useAppData';
import type { Category, Id } from '../../types';
import { TimerBar } from '../timer/TimerBar';
import { BackupReminder } from './BackupReminder';
import { Board } from './Board';
import { DayHeading } from './DayHeading';
import { ModeToggle } from './ModeToggle';
import styles from './TodayPage.module.css';

interface Props {
  userName: string;
  onOpenTask: (id: Id) => void;
}

export function TodayPage({ userName, onOpenTask }: Props) {
  const { today, settings, updateSettings } = useAppData();
  const switchMode = (focusMode: Category) => updateSettings({ focusMode });
  return (
    <>
      <section className={styles.top}>
        <DayHeading today={today} userName={userName} />
        <ModeToggle
          value={settings.focusMode}
          onChange={(focusMode) => updateSettings({ focusMode })}
        />
      </section>
      <BackupReminder />
      <TimerBar />
      <Board
        today={today}
        focusMode={settings.focusMode}
        onOpenTask={onOpenTask}
        onSwitchMode={switchMode}
      />
      <p className={styles.hint}>
        <span className={styles.laptopHint}>
          Drag cards to reorder, or drop a card on the slim strip to move it to the other list.
        </span>
        <span className={styles.phoneHint}>
          Press and hold a card to drag it; drop it on the bar below to move it to the other list.
        </span>
      </p>
    </>
  );
}

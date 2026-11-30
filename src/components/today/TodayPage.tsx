// The Today tab: date and greeting, the mode toggle, the backup reminder (when due),
// the timer bar (always shown here), the "Cards | List" switch and the Personal/Official board.
import { useAppData } from '../../state/useAppData';
import type { Category, Id } from '../../types';
import { TimerBar } from '../timer/TimerBar';
import { BackupReminder } from './BackupReminder';
import { Board } from './Board';
import { BoardViewToggle } from './BoardViewToggle';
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
      <TimerBar alwaysShow />
      <div className={styles.boardTools}>
        <BoardViewToggle
          value={settings.boardView}
          onChange={(boardView) => updateSettings({ boardView })}
        />
      </div>
      <Board
        today={today}
        focusMode={settings.focusMode}
        view={settings.boardView}
        onOpenTask={onOpenTask}
        onSwitchMode={switchMode}
      />
      <p className={styles.hint}>
        <span className={styles.laptopHint}>
          Click a task to pick it, then press Start. ✏️ opens its details. Drag to reorder, or drop
          it on the slim strip to move it to the other list.
        </span>
        <span className={styles.phoneHint}>
          Tap a task to pick it, then press Start. Press and hold to drag; drop it on the bar below
          to move it to the other list.
        </span>
      </p>
    </>
  );
}

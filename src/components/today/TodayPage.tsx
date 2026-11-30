// The Today tab (owner's final layout for the Board layout update):
// ONE sticky row under the header — "Hi <name> 👋" on the left; on the right, together:
// the compact timer box, Official | Personal, Cards | List. Then the backup reminder (when due),
// the board, and a small hint that disappears after the timer has been used 3 times.
// The daily quote is no longer here; it shows on the "All done for today!" screen.
import { showBoardHint } from '../../logic/hints';
import { useAppData } from '../../state/useAppData';
import type { Category, Id } from '../../types';
import { TimerBar } from '../timer/TimerBar';
import { BackupReminder } from './BackupReminder';
import { Board } from './Board';
import { BoardViewToggle } from './BoardViewToggle';
import { Greeting } from './Greeting';
import { ModeToggle } from './ModeToggle';
import styles from './TodayPage.module.css';

interface Props {
  userName: string;
  onOpenTask: (id: Id) => void;
}

export function TodayPage({ userName, onOpenTask }: Props) {
  const { today, settings, updateSettings, sessions, activeTimer } = useAppData();
  const switchMode = (focusMode: Category) => updateSettings({ focusMode });
  return (
    <div className={styles.page}>
      <div className={styles.row}>
        <Greeting userName={userName} />
        {/* The right-hand group wraps as ONE unit when the row is too narrow. */}
        <div className={styles.controls}>
          <TimerBar alwaysShow />
          <div className={styles.toggles}>
            <ModeToggle value={settings.focusMode} onChange={switchMode} />
            <BoardViewToggle
              value={settings.boardView}
              onChange={(boardView) => updateSettings({ boardView })}
            />
          </div>
        </div>
      </div>
      <BackupReminder />
      <Board
        today={today}
        focusMode={settings.focusMode}
        view={settings.boardView}
        onOpenTask={onOpenTask}
        onSwitchMode={switchMode}
      />
      {showBoardHint(sessions, activeTimer) && (
        <p className={styles.hint}>
          <span className={styles.laptopHint}>
            Click a task to pick it, then press Start. ✏️ opens its details. Drag to reorder, or
            drop it on the slim strip to move it to the other list.
          </span>
          <span className={styles.phoneHint}>
            Tap a task to pick it, then press Start. Press and hold to drag; drop it on the bar
            below to move it to the other list.
          </span>
        </p>
      )}
    </div>
  );
}

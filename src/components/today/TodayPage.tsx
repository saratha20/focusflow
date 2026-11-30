// The Today tab (owner's final layout for the Board layout update):
// ONE sticky row under the header — "Hi <name> 👋" on the left; on the right, together:
// the compact timer box, Official | Personal, Cards | List. Then the backup reminder (when due),
// the board (one list, full width), and a small hint that disappears after the timer has been
// used 3 times. The daily quote is in the header (wide screens) and on the "All done" screen.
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
      {/* The board's drag area also covers this row, so a dragged card can be dropped on the
          other button of the Official | Personal switch to move it there. */}
      <Board
        today={today}
        focusMode={settings.focusMode}
        view={settings.boardView}
        onOpenTask={onOpenTask}
        renderTop={(counts) => (
          <>
            <div className={styles.row}>
              <Greeting userName={userName} />
              {/* The right-hand group wraps as ONE unit when the row is too narrow. */}
              <div className={styles.controls}>
                <TimerBar alwaysShow />
                <div className={styles.toggles}>
                  <ModeToggle value={settings.focusMode} counts={counts} onChange={switchMode} />
                  <BoardViewToggle
                    value={settings.boardView}
                    onChange={(boardView) => updateSettings({ boardView })}
                  />
                </div>
              </div>
            </div>
            <BackupReminder />
          </>
        )}
      />
      {showBoardHint(sessions, activeTimer) && (
        <p className={styles.hint}>
          <span className={styles.laptopHint}>
            Click a task to pick it, then press Start. ✏️ opens its details. Drag to reorder, or
            drop it on the other Official / Personal button to move it there.
          </span>
          <span className={styles.phoneHint}>
            Tap a task to pick it, then press Start. Press and hold to drag; drop it on the other
            Official / Personal button to move it there.
          </span>
        </p>
      )}
    </div>
  );
}

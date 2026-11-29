// The Today tab: date and greeting, the mode toggle, and the Personal/Official board.
import { useAppData } from '../../state/useAppData';
import type { Id } from '../../types';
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
  return (
    <>
      <section className={styles.top}>
        <DayHeading today={today} userName={userName} />
        <ModeToggle
          value={settings.focusMode}
          onChange={(focusMode) => updateSettings({ focusMode })}
        />
      </section>
      <Board today={today} focusMode={settings.focusMode} onOpenTask={onOpenTask} />
      <p className={styles.hint}>
        <span className={styles.laptopHint}>
          Drag cards to reorder, or drop a card on the other list to change its category.
        </span>
        <span className={styles.phoneHint}>Press and hold a card to drag it.</span>
      </p>
    </>
  );
}

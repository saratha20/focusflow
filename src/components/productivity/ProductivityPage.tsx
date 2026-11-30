import { useState } from 'react';
import { startOfWeek } from '../../logic/dates';
import { daySummary, liveSession, timelineBlocks, weeklyTotals } from '../../logic/productivity';
import { useAppData } from '../../state/useAppData';
import { useNow } from '../../state/useNow';
import { DayPicker } from './DayPicker';
import { DayTimeline } from './DayTimeline';
import { DaySummary } from './DaySummary';
import { WeeklyBarChart } from './WeeklyBarChart';
import styles from './ProductivityPage.module.css';

/** The Productivity tab: pick a day, see its timeline and summary, and the week's chart. */
export function ProductivityPage() {
  const { today, sessions, tasks, habits, habitLogs, activeTimer, settings } = useAppData();
  const [day, setDay] = useState(today);

  // While the timer runs, refresh every second so the "now" block grows on the timeline.
  const now = useNow(activeTimer?.status === 'running');
  const live = liveSession(activeTimer, tasks, now);
  const allSessions = live ? [...sessions, live] : sessions;

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <h1 className={styles.heading}>Productivity</h1>
        <DayPicker day={day} today={today} onChange={setDay} />
      </header>

      <div className={styles.layout}>
        <DayTimeline
          blocks={timelineBlocks(allSessions, day)}
          startHour={settings.timelineStartHour}
          endHour={settings.timelineEndHour}
        />
        <div className={styles.side}>
          <DaySummary summary={daySummary(allSessions, tasks, habits, habitLogs, day)} />
          <WeeklyBarChart
            totals={weeklyTotals(allSessions, startOfWeek(day))}
            selected={day}
            today={today}
            onSelect={setDay}
          />
        </div>
      </div>
    </div>
  );
}

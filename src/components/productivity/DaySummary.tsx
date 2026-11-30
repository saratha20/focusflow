import { formatDuration } from '../../logic/timer';
import type { DaySummary as Summary } from '../../logic/productivity';
import { CategoryPill } from '../common/CategoryPill';
import styles from './DaySummary.module.css';

/** "1 h 5 min", or "0 min" when nothing was tracked (same style as the weekly chart). */
const time = (ms: number) => (ms > 0 ? formatDuration(ms) : '0 min');

/** The day in numbers: focus time, Official vs Personal, tasks and habits done, time per task. */
export function DaySummary({ summary }: { summary: Summary }) {
  const longest = summary.perTask[0]?.ms ?? 0;

  return (
    <section className={styles.card} aria-labelledby="summary-title">
      <h2 id="summary-title" className={styles.title}>
        Summary
      </h2>

      <dl className={styles.tiles}>
        <div className={`${styles.tile} ${styles.total}`}>
          <dt>Focused time</dt>
          <dd>{time(summary.totalMs)}</dd>
        </div>
        <div className={`${styles.tile} ${styles.official}`}>
          <dt>Official</dt>
          <dd>{time(summary.officialMs)}</dd>
        </div>
        <div className={`${styles.tile} ${styles.personal}`}>
          <dt>Personal</dt>
          <dd>{time(summary.personalMs)}</dd>
        </div>
        <div className={styles.tile}>
          <dt>Tasks completed</dt>
          <dd>{summary.tasksCompleted}</dd>
        </div>
        <div className={styles.tile}>
          <dt>Habits done</dt>
          <dd>
            {summary.habitsTotal > 0 ? `${summary.habitsDone} / ${summary.habitsTotal}` : '–'}
          </dd>
        </div>
      </dl>

      {summary.perTask.length > 0 && (
        <>
          <h3 className={styles.subtitle}>Time per task</h3>
          <ul className={styles.tasks}>
            {summary.perTask.map((t) => (
              <li key={t.taskId} className={styles.task}>
                <div className={styles.row}>
                  <span className={styles.name}>{t.title}</span>
                  <CategoryPill category={t.category} />
                  <span className={styles.ms}>{formatDuration(t.ms)}</span>
                </div>
                {/* Bar length compared with the task that took longest (decoration only). */}
                <div className={styles.track} aria-hidden="true">
                  <div
                    className={`${styles.bar} ${styles[t.category]}`}
                    style={{ width: `${(t.ms / longest) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

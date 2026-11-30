import type { CSSProperties } from 'react';
import { formatDuration } from '../../logic/timer';
import {
  formatHourMark,
  formatTime,
  timelineGaps,
  timelineHours,
  type TimelineBlock,
} from '../../logic/productivity';
import styles from './DayTimeline.module.css';

/** Height of one hour on the timeline, in pixels. */
const HOUR_PX = 48;
/** Blocks shorter than this many pixels only show their colour (the name is in the tooltip). */
const ROOM_FOR_TWO_LINES = 34;
const ROOM_FOR_ONE_LINE = 16;
/** Breaks shorter than this many pixels (about 15 min) get no "Break · …" label. */
const ROOM_FOR_BREAK_LABEL = 12;

interface Props {
  blocks: TimelineBlock[];
  startHour: number;
  endHour: number;
}

/** A sentence describing one block, e.g. "Write report, Official, 9:00 AM to 9:25 AM, 25 min". */
function describe(b: TimelineBlock): string {
  const category = b.category === 'official' ? 'Official' : 'Personal';
  const until = b.live ? 'now' : formatTime(b.end);
  return `${b.title}, ${category}, ${formatTime(b.start)} to ${until}, ${formatDuration(b.end - b.start)}`;
}

/** The vertical day timeline: coloured blocks for work sessions, empty space for breaks. */
export function DayTimeline({ blocks, startHour, endHour }: Props) {
  const hours = timelineHours(blocks, startHour, endHour);
  const top = (minute: number) => ((minute - hours.startHour * 60) / 60) * HOUR_PX;
  const marks = Array.from(
    { length: hours.endHour - hours.startHour + 1 },
    (_, i) => hours.startHour + i,
  );
  const gaps = timelineGaps(blocks);

  return (
    <section className={styles.card} aria-labelledby="timeline-title">
      <div className={styles.top}>
        <h2 id="timeline-title" className={styles.title}>
          Timeline
        </h2>
        <ul className={styles.legend} aria-label="Colour key">
          <li>
            <span className={`${styles.swatch} ${styles.official}`} aria-hidden="true" /> Official
          </li>
          <li>
            <span className={`${styles.swatch} ${styles.personal}`} aria-hidden="true" /> Personal
          </li>
        </ul>
      </div>

      {blocks.length === 0 && (
        <p className={styles.empty}>
          No focus time on this day yet. Start a timer on a task and your work shows up here.
        </p>
      )}

      <div
        className={styles.grid}
        style={{ height: (hours.endHour - hours.startHour) * HOUR_PX } as CSSProperties}
      >
        {marks.map((hour) => (
          <div
            key={hour}
            className={styles.mark}
            style={{ top: (hour - hours.startHour) * HOUR_PX }}
          >
            <span className={styles.hour}>{formatHourMark(hour)}</span>
          </div>
        ))}

        {gaps.map((g) => {
          const height = top(g.endMinute) - top(g.startMinute);
          if (height < ROOM_FOR_BREAK_LABEL) return null; // too small to write in
          return (
            <p key={g.start} className={styles.gap} style={{ top: top(g.startMinute), height }}>
              Break · {formatDuration(g.end - g.start)}
            </p>
          );
        })}

        <ol className={styles.blocks}>
          {blocks.map((b) => {
            const height = Math.max(4, top(b.endMinute) - top(b.startMinute));
            const label = describe(b);
            return (
              <li
                key={`${b.id}-${b.start}`}
                className={`${styles.block} ${styles[b.category]} ${b.live ? styles.live : ''}`}
                style={{ top: top(b.startMinute), height }}
                title={label}
                aria-label={label}
              >
                {height >= ROOM_FOR_ONE_LINE && (
                  <span className={styles.name} aria-hidden="true">
                    {b.title}
                  </span>
                )}
                {height >= ROOM_FOR_TWO_LINES && (
                  <span className={styles.time} aria-hidden="true">
                    {formatTime(b.start)} – {b.live ? 'now' : formatTime(b.end)} ·{' '}
                    {formatDuration(b.end - b.start)}
                    {b.live && <span className={styles.running}>Running</span>}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

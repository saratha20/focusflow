import type { CSSProperties } from 'react';
import { formatDuration } from '../../logic/timer';
import {
  formatHourMark,
  formatTime,
  placeBlocks,
  timelineHours,
  type TimelineBlock,
} from '../../logic/productivity';
import styles from './DayTimeline.module.css';

/** Layout sizes in pixels (the maths is in placeBlocks, logic/productivity.ts). */
const LAYOUT = {
  hourPx: 120, // 2 px per minute
  minHeight: 24, // every block fits its name, even a 1-minute session
  liveMinHeight: 44, // the running block fits its name, "Running" tag and time
  spacing: 4, // two separate sessions never touch
  minBreakMs: 5 * 60_000, // shorter breaks are a small space without a label
};
/** Blocks at least this tall also show their times on a second line. */
const ROOM_FOR_TWO_LINES = 40;
/** Breaks need this much space for their "Break · …" label. */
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
  const placed = placeBlocks(blocks, hours.startHour, LAYOUT);
  const marks = Array.from(
    { length: hours.endHour - hours.startHour + 1 },
    (_, i) => hours.startHour + i,
  );
  // Usually the hours set the height; pushed-down blocks late at night can need a bit more.
  const last = placed[placed.length - 1];
  const height = Math.max(
    (hours.endHour - hours.startHour) * LAYOUT.hourPx,
    last ? last.top + last.height : 0,
  );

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

      {/* An empty day has no grid: just the friendly message above. */}
      {blocks.length > 0 && (
        <div className={styles.grid} style={{ height } as CSSProperties}>
          {marks.map((hour) => (
            <div
              key={hour}
              className={styles.mark}
              style={{ top: (hour - hours.startHour) * LAYOUT.hourPx }}
            >
              <span className={styles.hour}>{formatHourMark(hour)}</span>
            </div>
          ))}

          {placed.map(({ block, breakBefore: gap }) =>
            gap && gap.height >= ROOM_FOR_BREAK_LABEL ? (
              <p
                key={`break-${block.id}-${block.start}`}
                className={styles.gap}
                style={{ top: gap.top, height: gap.height }}
              >
                Break · {formatDuration(gap.ms)}
              </p>
            ) : null,
          )}

          <ol className={styles.blocks}>
            {placed.map(({ block: b, top, height }) => {
              const label = describe(b);
              return (
                <li
                  key={`${b.id}-${b.start}`}
                  className={`${styles.block} ${styles[b.category]} ${b.live ? styles.live : ''}`}
                  style={{ top, height }}
                  title={label}
                  aria-label={label}
                >
                  {/* The Running tag sits on the name line, so it always shows. */}
                  <span className={styles.nameLine} aria-hidden="true">
                    <span className={styles.name}>
                      {b.title}
                      {/* No room for the times line: show the length next to the name. */}
                      {height < ROOM_FOR_TWO_LINES && ` · ${formatDuration(b.end - b.start)}`}
                    </span>
                    {b.live && <span className={styles.running}>Running</span>}
                  </span>
                  {height >= ROOM_FOR_TWO_LINES && (
                    <span className={styles.time} aria-hidden="true">
                      {formatTime(b.start)} – {b.live ? 'now' : formatTime(b.end)} ·{' '}
                      {formatDuration(b.end - b.start)}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}

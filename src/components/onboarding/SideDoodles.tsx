import type { CSSProperties, ReactNode } from 'react';
import styles from './SideDoodles.module.css';

/** One small picture and where it floats inside its side column (percentages). */
export interface Doodle {
  name: string; // only for React keys and tests; the pictures are decorative
  x: number; // left, in % of the side column
  y: number; // top, in % of the side column
  rotate: number; // tilt in degrees
  size: number; // width in px
  delay: number; // float animation delay in seconds, so they don't bob together
  art: ReactNode; // the <svg> drawing (viewBox 0 0 64 64)
}

interface Props {
  side: 'left' | 'right';
  doodles: Doodle[];
}

/**
 * A column of loosely scattered, slightly see-through pictures beside the welcome card.
 * Decorative only (aria-hidden), and hidden on narrow screens so it never covers the card.
 */
export function SideDoodles({ side, doodles }: Props) {
  return (
    <div
      className={`${styles.column} ${styles[side]}`}
      aria-hidden="true"
      data-testid={`doodles-${side}`}
    >
      {doodles.map((d) => {
        // CSS variables let the stylesheet do the positioning, tilt and float animation.
        const position = {
          // min() keeps the picture inside its column on smaller windows.
          left: `min(${d.x}%, calc(100% - ${d.size + 12}px))`,
          top: `${d.y}%`,
          width: d.size,
          '--tilt': `${d.rotate}deg`,
          animationDelay: `${d.delay}s`,
        } as CSSProperties;
        return (
          <svg
            key={d.name}
            className={styles.doodle}
            style={position}
            viewBox="0 0 64 64"
            focusable="false"
            data-doodle={d.name}
          >
            {d.art}
          </svg>
        );
      })}
    </div>
  );
}

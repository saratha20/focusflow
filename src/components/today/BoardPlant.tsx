// A small drawing in the bottom-right corner of the board that changes every day
// (plantForDate). Seven original flat pastel doodles in the welcome-screen style.
// Purely decorative: in the board's reserved bottom strip, behind everything, not clickable,
// hidden from screen readers.
import type { ReactNode } from 'react';
import { plantForDate, type Plant } from '../../logic/dailyPlant';
import type { LocalDate } from '../../types';
import s from '../onboarding/SideDoodles.module.css';
import styles from './BoardPlant.module.css';

/** Pot shared by most drawings (drawn last, in front of the stems). */
const Pot = ({ cls = s.lilac }: { cls?: string | undefined }) => (
  <>
    <path className={cls} d="M20 46 h24 l-3 16 h-18 z" />
    <rect className={cls} x="18" y="43" width="28" height="5" rx="2" />
  </>
);

/** Five round petals around a centre. */
const Flower = (p: { x: number; y: number; r: number; petal: string | undefined }) => (
  <g>
    {[0, 72, 144, 216, 288].map((a) => (
      <circle
        key={a}
        className={p.petal}
        cx={p.x + p.r * 1.1 * Math.cos((a * Math.PI) / 180)}
        cy={p.y + p.r * 1.1 * Math.sin((a * Math.PI) / 180)}
        r={p.r}
      />
    ))}
    <circle className={s.peach} cx={p.x} cy={p.y} r={p.r * 0.75} />
  </g>
);

const ART: Record<Plant, ReactNode> = {
  tulip: (
    <>
      <path className={s.ink} d="M32 44 V20" />
      <path className={s.mint} d="M32 42 c-10 -2 -14 -10 -12 -18 c8 2 12 8 12 18 z" />
      <path className={s.pink} d="M24 10 l4 6 l4 -8 l4 8 l4 -6 v8 a8 8 0 0 1 -16 0 z" />
      <Pot cls={s.lemon} />
    </>
  ),
  succulent: (
    <>
      <path className={s.mint} d="M32 44 c-12 0 -18 -6 -18 -12 c8 0 14 4 18 12 z" />
      <path className={s.mint} d="M32 44 c12 0 18 -6 18 -12 c-8 0 -14 4 -18 12 z" />
      <path className={s.lilac} d="M32 44 c-6 -6 -6 -16 0 -24 c6 8 6 18 0 24 z" />
      <path className={s.pink} d="M32 44 c-4 -4 -4 -10 0 -14 c4 4 4 10 0 14 z" />
      <Pot cls={s.peach} />
    </>
  ),
  sunflower: (
    <>
      <path className={s.ink} d="M32 44 V26" />
      <path className={s.mint} d="M32 40 c8 -1 12 -6 12 -12 c-7 0 -11 5 -12 12 z" />
      <Flower x={32} y={18} r={6} petal={s.lemon} />
      <circle className={s.peach} cx="32" cy="18" r="5" />
      <Pot />
    </>
  ),
  fern: (
    <>
      <path className={s.ink} d="M32 44 V10" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <ellipse
            className={s.mint}
            cx={27}
            cy={16 + i * 7}
            rx="5"
            ry="2.5"
            transform={`rotate(-25 27 ${16 + i * 7})`}
          />
          <ellipse
            className={s.mint}
            cx={37}
            cy={16 + i * 7}
            rx="5"
            ry="2.5"
            transform={`rotate(25 37 ${16 + i * 7})`}
          />
        </g>
      ))}
      <Pot cls={s.peach} />
    </>
  ),
  cactus: (
    <>
      <rect className={s.mint} x="26" y="14" width="12" height="32" rx="6" />
      <path className={s.mint} d="M26 30 h-6 a3 3 0 0 1 -3 -3 v-7 a3 3 0 0 1 6 0 v4 h3 z" />
      <path className={s.mint} d="M38 26 h6 a3 3 0 0 0 3 -3 v-5 a3 3 0 0 0 -6 0 v2 h-3 z" />
      <Flower x={32} y={12} r={2.5} petal={s.pink} />
      <Pot cls={s.lemon} />
    </>
  ),
  daisy: (
    <>
      <path className={s.ink} d="M32 44 C30 34 24 28 22 22 M32 44 C34 34 40 30 42 24" />
      <path className={s.mint} d="M32 42 c-8 0 -10 -6 -10 -10 c6 0 10 4 10 10 z" />
      <Flower x={22} y={18} r={4.5} petal={s.lemon} />
      <Flower x={42} y={20} r={4} petal={s.lilac} />
      <Pot cls={s.pink} />
    </>
  ),
  lavender: (
    <>
      <path className={s.ink} d="M32 44 V14 M32 44 L22 18 M32 44 L42 18" />
      {[22, 32, 42].map((x, i) =>
        [0, 1, 2, 3].map((j) => (
          <ellipse
            key={`${x}-${j}`}
            className={s.lilac}
            cx={x + (i === 1 ? 0 : (i === 0 ? 1 : -1) * j * 0.8)}
            cy={(i === 1 ? 12 : 16) + j * 5}
            rx="3"
            ry="2.6"
          />
        )),
      )}
      <Pot cls={s.lemon} />
    </>
  ),
};

export function BoardPlant({ today }: { today: LocalDate }) {
  const plant = plantForDate(today);
  return (
    <svg
      className={styles.plant}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      data-plant={plant}
    >
      <g className={styles.sway}>{ART[plant]}</g>
    </svg>
  );
}

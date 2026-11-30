// A soft, hand-drawn style plant with flowers for the bottom-right corner of the board.
// Original drawing in the same flat pastel style as the welcome-screen doodles.
// Purely decorative: behind the cards, can't be clicked, hidden from screen readers.
import s from '../onboarding/SideDoodles.module.css';
import styles from './BoardPlant.module.css';

export function BoardPlant() {
  return (
    <svg className={styles.plant} viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <g className={styles.sway}>
        {/* stems */}
        <path
          className={s.ink}
          d="M60 112 C58 90 52 70 40 48 M60 112 C62 86 70 66 84 40 M60 112 V60"
        />
        {/* leaves */}
        <path className={s.mint} d="M58 96 c-18 -2 -28 -14 -26 -28 c14 2 26 12 26 28 z" />
        <path className={s.mint} d="M62 88 c16 -2 26 -12 26 -26 c-14 0 -24 10 -26 26 z" />
        <path className={s.mint} d="M60 74 c-8 -6 -10 -16 -6 -24 c8 6 10 14 6 24 z" />
        {/* flowers: five petals around a centre */}
        <Flower x={40} y={44} petal={s.lilac} />
        <Flower x={84} y={36} petal={s.lemon} />
        <Flower x={60} y={54} petal={s.pink} small />
      </g>
      {/* pot */}
      <path className={s.lilac} d="M34 110 h52 l-6 34 h-40 z" />
      <rect className={s.lilac} x="30" y="104" width="60" height="10" rx="4" />
      <path className={s.ink} d="M44 126 q16 6 32 0" />
    </svg>
  );
}

/** Five round petals around a centre. (`petal` is a CSS Module class, so it may be undefined.) */
function Flower(props: { x: number; y: number; petal: string | undefined; small?: boolean }) {
  const { x, y, petal, small } = props;
  const r = small ? 5 : 7;
  const d = small ? 6 : 8;
  return (
    <g>
      {[0, 72, 144, 216, 288].map((angle) => (
        <circle
          key={angle}
          className={petal}
          cx={x + d * Math.cos((angle * Math.PI) / 180)}
          cy={y + d * Math.sin((angle * Math.PI) / 180)}
          r={r}
        />
      ))}
      <circle className={s.peach} cx={x} cy={y} r={small ? 3.5 : 5} />
    </g>
  );
}

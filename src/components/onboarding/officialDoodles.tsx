// Left side of the welcome screen: "Official / work" pictures.
// Flat shapes in the pastel accents, same style as WelcomeIllustration.
import type { Doodle } from './SideDoodles';
import s from './SideDoodles.module.css';

export const OFFICIAL_DOODLES: Doodle[] = [
  {
    name: 'laptop',
    x: 52,
    y: 8,
    rotate: -6,
    size: 96,
    delay: 0,
    art: (
      <>
        <rect className={s.lilac} x="10" y="12" width="44" height="30" rx="4" />
        <rect className={s.white} x="14" y="16" width="36" height="22" rx="2" />
        <path className={s.ink} d="M22 27 l4 4 l8 -8" />
        <path className={s.lemon} d="M4 44 h56 l-4 8 h-48 z" />
      </>
    ),
  },
  {
    name: 'coffee mug',
    x: 14,
    y: 22,
    rotate: 8,
    size: 72,
    delay: -1.5,
    art: (
      <>
        <path className={s.linePeach} d="M44 30 h4 a7 7 0 0 1 0 14 h-4" />
        <rect className={s.peach} x="14" y="24" width="32" height="32" rx="6" />
        <path className={s.ink} d="M24 10 q3 4 0 8 M34 8 q3 4 0 8" />
      </>
    ),
  },
  {
    name: 'calendar',
    x: 60,
    y: 38,
    rotate: 5,
    size: 84,
    delay: -3,
    art: (
      <>
        <rect className={s.white} x="8" y="12" width="48" height="44" rx="6" />
        <path className={s.lemon} d="M8 18 a6 6 0 0 1 6 -6 h36 a6 6 0 0 1 6 6 v8 h-48 z" />
        <path className={s.ink} d="M20 8 v8 M44 8 v8" />
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              className={row === 1 && col === 2 ? s.pink : s.lilac}
              x={14 + col * 10}
              y={31 + row * 8}
              width="6"
              height="5"
              rx="1.5"
            />
          )),
        )}
      </>
    ),
  },
  {
    name: 'sticky notes',
    x: 10,
    y: 52,
    rotate: -10,
    size: 76,
    delay: -4.5,
    art: (
      <>
        <rect className={s.mint} x="6" y="6" width="34" height="34" rx="3" />
        <rect
          className={s.peach}
          x="24"
          y="24"
          width="34"
          height="34"
          rx="3"
          transform="rotate(8 41 41)"
        />
        <path className={s.ink} d="M30 36 h18 M30 44 h12" transform="rotate(8 41 41)" />
      </>
    ),
  },
  {
    name: 'pen',
    x: 66,
    y: 66,
    rotate: -25,
    size: 88,
    delay: -2,
    art: (
      <>
        <rect className={s.lilac} x="10" y="27" width="38" height="10" rx="3" />
        <rect className={s.pink} x="6" y="27" width="8" height="10" rx="3" />
        <path className={s.lemon} d="M48 27 l10 5 l-10 5 z" />
        <path className={s.ink} d="M18 27 v-4 h14" />
      </>
    ),
  },
  {
    name: 'chart',
    x: 24,
    y: 76,
    rotate: 6,
    size: 80,
    delay: -5,
    art: (
      <>
        <rect className={s.white} x="6" y="8" width="52" height="48" rx="8" />
        <rect className={s.lemon} x="15" y="32" width="8" height="16" rx="2" />
        <rect className={s.mint} x="28" y="22" width="8" height="26" rx="2" />
        <rect className={s.pink} x="41" y="15" width="8" height="33" rx="2" />
      </>
    ),
  },
];

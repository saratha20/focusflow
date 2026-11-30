// Right side of the welcome screen: "Personal" pictures.
// Flat shapes in the pastel accents, same style as WelcomeIllustration.
import type { Doodle } from './SideDoodles';
import s from './SideDoodles.module.css';

export const PERSONAL_DOODLES: Doodle[] = [
  {
    name: 'plant',
    x: 18,
    y: 8,
    rotate: 5,
    size: 84,
    delay: -1,
    art: (
      <>
        <path className={s.mint} d="M32 38 c-14 -2 -20 -12 -18 -24 c12 2 18 10 18 24 z" />
        <path className={s.mint} d="M32 38 c12 -2 18 -10 18 -20 c-10 0 -18 8 -18 20 z" />
        <path className={s.ink} d="M32 38 v-14" />
        <path className={s.peach} d="M18 38 h28 l-4 20 h-20 z" />
      </>
    ),
  },
  {
    name: 'headphones',
    x: 58,
    y: 22,
    rotate: -8,
    size: 80,
    delay: -3.5,
    art: (
      <>
        <path className={s.lineLilac} d="M14 38 v-6 a18 18 0 0 1 36 0 v6" />
        <rect className={s.pink} x="8" y="34" width="12" height="20" rx="5" />
        <rect className={s.pink} x="44" y="34" width="12" height="20" rx="5" />
      </>
    ),
  },
  {
    name: 'book',
    x: 12,
    y: 40,
    rotate: -7,
    size: 80,
    delay: -2,
    art: (
      <>
        <rect className={s.white} x="12" y="12" width="42" height="44" rx="4" />
        <rect className={s.lilac} x="8" y="8" width="40" height="44" rx="4" />
        <rect className={s.lilac} x="8" y="8" width="7" height="44" rx="3" />
        <path className={s.ink} d="M22 20 h18 M22 27 h12" />
      </>
    ),
  },
  {
    name: 'dumbbell',
    x: 60,
    y: 52,
    rotate: 20,
    size: 84,
    delay: -4,
    art: (
      <>
        <rect className={s.lilac} x="14" y="29" width="36" height="6" rx="3" />
        <rect className={s.mint} x="6" y="18" width="10" height="28" rx="4" />
        <rect className={s.mint} x="48" y="18" width="10" height="28" rx="4" />
      </>
    ),
  },
  {
    name: 'shopping bag',
    x: 20,
    y: 70,
    rotate: 8,
    size: 76,
    delay: -5.5,
    art: (
      <>
        <path className={s.ink} d="M24 24 v-6 a8 8 0 0 1 16 0 v6" />
        <path className={s.peach} d="M12 22 h40 l-3 34 h-34 z" />
        <path
          className={s.white}
          d="M32 46 c-5 -3.5 -8 -6 -8 -9 a4 4 0 0 1 8 -1.5 a4 4 0 0 1 8 1.5 c0 3 -3 5.5 -8 9 z"
        />
      </>
    ),
  },
  {
    name: 'heart',
    x: 64,
    y: 78,
    rotate: -12,
    size: 60,
    delay: -0.5,
    art: (
      <path
        className={s.pink}
        d="M32 54 c-16 -11 -24 -19 -24 -28 a11 11 0 0 1 24 -5 a11 11 0 0 1 24 5 c0 9 -8 17 -24 28 z"
      />
    ),
  },
];

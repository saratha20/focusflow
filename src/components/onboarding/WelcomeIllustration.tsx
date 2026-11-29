import styles from './WelcomeIllustration.module.css';

/**
 * A small decorative picture for the welcome screen: a to-do card with ticks, a clock,
 * a heart and sparkles, coloured with the stronger pastel accents so it "pops".
 * Purely decorative, so screen readers skip it (aria-hidden).
 */
export function WelcomeIllustration() {
  return (
    <svg className={styles.art} viewBox="0 0 220 120" aria-hidden="true" focusable="false">
      {/* To-do card */}
      <rect className={styles.card} x="44" y="14" width="96" height="96" rx="14" />
      {[38, 62, 86].map((y, i) => (
        <g key={y}>
          <circle className={i < 2 ? styles.tickDone : styles.tickOpen} cx="64" cy={y} r="8" />
          {i < 2 && <path className={styles.tickMark} d={`M60 ${y} l3 3 l5 -6`} />}
          <rect
            className={styles.line}
            x="78"
            y={y - 3}
            width={i === 1 ? 34 : 48}
            height="6"
            rx="3"
          />
        </g>
      ))}

      {/* Clock */}
      <circle className={styles.clock} cx="168" cy="52" r="26" />
      <circle className={styles.clockFace} cx="168" cy="52" r="19" />
      <path className={styles.hands} d="M168 40 V52 L177 57" />

      {/* Heart */}
      <path
        className={styles.heart}
        d="M176 100 c-10 -7 -16 -12 -16 -18 a7 7 0 0 1 16 -3 a7 7 0 0 1 16 3 c0 6 -6 11 -16 18 z"
      />

      {/* Sparkles */}
      <path className={styles.sparkle} d="M24 30 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" />
      <path
        className={styles.sparkleSmall}
        d="M200 14 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z"
      />
      <circle className={styles.dot} cx="26" cy="92" r="6" />
    </svg>
  );
}

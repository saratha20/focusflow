// Fires a burst of confetti. The confetti library is loaded only when it's first needed,
// so it doesn't slow down opening the app. Skipped for people who ask for less motion.
export function fireConfetti(): void {
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;
  // Confetti draws on a <canvas>; skip it where drawing isn't available.
  if (!document.createElement('canvas').getContext?.('2d')) return;
  import('canvas-confetti')
    .then(({ default: confetti }) => {
      const burst = { particleCount: 70, spread: 75, disableForReducedMotion: true, zIndex: 200 };
      confetti({ ...burst, origin: { x: 0.3, y: 0.6 }, angle: 60 });
      confetti({ ...burst, origin: { x: 0.7, y: 0.6 }, angle: 120 });
    })
    .catch(() => {
      // No confetti is fine — the popup still celebrates.
    });
}

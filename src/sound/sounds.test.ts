import { describe, expect, it } from 'vitest';
import type { SoundTheme } from '../types';
import { MELODIES, melodyLength, midiToHz, playSound } from './sounds';

const THEMES: SoundTheme[] = ['arcade', 'soft-chimes', 'classic'];

describe('celebration sounds', () => {
  it.each(THEMES)('%s theme has all five sounds', (theme) => {
    expect(Object.keys(MELODIES[theme]).sort()).toEqual([
      'bigChime',
      'chime',
      'fanfare',
      'levelUp',
      'pop',
    ]);
  });

  it.each(THEMES)('%s: lengths fit the requirements', (theme) => {
    const m = MELODIES[theme];
    expect(melodyLength(m.pop)).toBeLessThan(0.5); // a tiny "pop"
    expect(melodyLength(m.levelUp)).toBeGreaterThanOrEqual(1); // short jingle: 1–3 s
    expect(melodyLength(m.levelUp)).toBeLessThanOrEqual(3);
    expect(melodyLength(m.fanfare)).toBeGreaterThanOrEqual(2.5); // victory fanfare: ~3 s
    expect(melodyLength(m.fanfare)).toBeLessThanOrEqual(3.5);
    // Habits: the "all habits done" chime is bigger (longer) than a single tick's chime.
    expect(melodyLength(m.bigChime)).toBeGreaterThan(melodyLength(m.chime));
    expect(melodyLength(m.bigChime)).toBeLessThanOrEqual(3);
  });

  it('turns note numbers into the right pitch', () => {
    expect(midiToHz(69)).toBe(440);
    expect(midiToHz(81)).toBe(880);
  });

  it('stays silent (and does not crash) where the browser has no audio', () => {
    expect(() =>
      playSound('levelUp', { soundOn: true, volume: 0.7, soundTheme: 'arcade' }),
    ).not.toThrow();
  });
});

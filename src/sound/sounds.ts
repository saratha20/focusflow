// Celebration sounds, made in code with the browser's Web Audio API.
// No sound files and no music by anyone else: each sound is a few simple notes we write here,
// so there are no copyright worries and nothing extra to download.
//
// Browsers only allow sound after the user has clicked something. Every sound in the app is
// played right after a click (Stop → "Yes", ticking a box, "Preview"), so this is always true.
import type { Settings, SoundTheme } from '../types';

/**
 * The moments that have a sound: levelUp = task done, pop = sub-task ticked,
 * chime = habit ticked, bigChime = all of today's habits done, fanfare = all tasks done.
 */
export type SoundName = 'levelUp' | 'pop' | 'chime' | 'bigChime' | 'fanfare';

/** One note: which MIDI note (60 = middle C), when it starts and how long it lasts (seconds). */
export interface Note {
  midi: number;
  at: number;
  length: number;
}

export interface Melody {
  /** The "colour" of the sound: square = retro game, sine = soft bell, triangle = gentle classic. */
  wave: OscillatorType;
  /** How loud each note is before the volume setting (square waves sound louder, so lower). */
  loudness: number;
  notes: Note[];
}

/** Several notes at the same time (a chord). */
const chord = (midis: number[], at: number, length: number): Note[] =>
  midis.map((midi) => ({ midi, at, length }));

/** Notes one after another, `gap` seconds apart. */
const run = (midis: number[], start: number, gap: number, length: number): Note[] =>
  midis.map((midi, i) => ({ midi, at: start + i * gap, length }));

/** Every sound for every theme. All tunes are simple scales and chords written for FocusFlow. */
export const MELODIES: Record<SoundTheme, Record<SoundName, Melody>> = {
  arcade: {
    levelUp: {
      wave: 'square',
      loudness: 0.12,
      notes: [
        ...run([60, 64, 67, 72], 0, 0.09, 0.1),
        ...run([76, 79], 0.42, 0.1, 0.1),
        { midi: 84, at: 0.62, length: 0.45 },
      ],
    },
    pop: { wave: 'square', loudness: 0.1, notes: run([84, 91], 0, 0.05, 0.07) },
    chime: { wave: 'square', loudness: 0.1, notes: run([76, 83, 88], 0, 0.12, 0.35) },
    bigChime: {
      wave: 'square',
      loudness: 0.1,
      notes: [...run([76, 79, 83, 88], 0, 0.1, 0.25), ...chord([79, 83, 88], 0.45, 0.8)],
    },
    fanfare: {
      wave: 'square',
      loudness: 0.1,
      notes: [
        ...run([60, 64, 67, 72], 0, 0.12, 0.14),
        ...run([65, 69, 72, 77], 0.6, 0.12, 0.14),
        ...run([67, 71, 74, 79], 1.2, 0.12, 0.14),
        ...chord([72, 76, 79, 84], 1.9, 1.0),
      ],
    },
  },
  'soft-chimes': {
    levelUp: { wave: 'sine', loudness: 0.3, notes: run([72, 76, 79], 0, 0.18, 0.9) },
    pop: { wave: 'sine', loudness: 0.3, notes: [{ midi: 88, at: 0, length: 0.25 }] },
    chime: { wave: 'sine', loudness: 0.3, notes: run([79, 84], 0, 0.2, 1.1) },
    bigChime: {
      wave: 'sine',
      loudness: 0.28,
      notes: [...run([72, 76, 79, 84], 0, 0.18, 1.0), ...chord([76, 84, 88], 0.75, 1.2)],
    },
    fanfare: {
      wave: 'sine',
      loudness: 0.28,
      notes: [...run([72, 76, 79, 84], 0, 0.3, 1.2), ...chord([79, 84, 88], 1.6, 1.4)],
    },
  },
  classic: {
    levelUp: {
      wave: 'triangle',
      loudness: 0.35,
      notes: [...run([67, 72, 76], 0, 0.15, 0.15), { midi: 79, at: 0.45, length: 0.6 }],
    },
    pop: { wave: 'triangle', loudness: 0.35, notes: [{ midi: 79, at: 0, length: 0.09 }] },
    chime: { wave: 'triangle', loudness: 0.3, notes: [{ midi: 84, at: 0, length: 0.9 }] },
    bigChime: {
      wave: 'triangle',
      loudness: 0.3,
      notes: [...run([72, 76, 79], 0, 0.15, 0.4), { midi: 84, at: 0.45, length: 1.0 }],
    },
    fanfare: {
      wave: 'triangle',
      loudness: 0.3,
      notes: [
        ...run([60, 67, 72], 0, 0.25, 0.2),
        { midi: 76, at: 0.75, length: 0.3 },
        ...run([72, 76], 1.1, 0.25, 0.2),
        ...chord([72, 76, 79], 1.6, 1.3),
      ],
    },
  },
};

/** How long a melody lasts, in seconds. */
export function melodyLength(melody: Melody): number {
  return Math.max(...melody.notes.map((n) => n.at + n.length));
}

/** MIDI note number → frequency in Hz (69 = the A above middle C = 440 Hz). */
export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// One shared AudioContext for the whole app, created the first time a sound plays.
let audio: AudioContext | null = null;

function getAudio(): AudioContext | null {
  if (audio) return audio;
  const Ctor = typeof window === 'undefined' ? undefined : window.AudioContext;
  if (!Ctor) return null; // very old browser (or the test runner): just stay silent
  audio = new Ctor();
  return audio;
}

/** Plays a sound using the user's sound settings (does nothing if sound is off). */
export function playSound(
  name: SoundName,
  settings: Pick<Settings, 'soundOn' | 'volume' | 'soundTheme'>,
): void {
  if (!settings.soundOn || settings.volume <= 0) return;
  try {
    const ctx = getAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const melody = MELODIES[settings.soundTheme][name];
    const start = ctx.currentTime + 0.02;
    for (const note of melody.notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = melody.wave;
      osc.frequency.value = midiToHz(note.midi);
      // Each note fades in very quickly and then fades out, so there are no clicks.
      const t0 = start + note.at;
      const peak = melody.loudness * settings.volume;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + note.length + 0.05);
    }
  } catch {
    // A sound failing must never break the app.
  }
}

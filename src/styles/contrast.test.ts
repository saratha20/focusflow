// Checks that the colours in tokens.css keep text readable (WCAG AA: at least 4.5:1) in BOTH
// themes, Pastel and Vibrant, and that no big area is blue (DESIGN.md decision 77).
// If someone changes a colour later and makes it too faint, this test fails.
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TASK_COLORS } from '../logic/colors';
import { HABIT_COLORS } from '../logic/habits';
import type { ThemeName } from '../types';

// Tests run from the project folder, so this finds src/styles/tokens.css.
const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g, // drop comments
  '',
);

/** Every `--name: value;` in each block, by block: shared (:root), pastel and vibrant. */
const blocks: Record<'base' | ThemeName, Record<string, string>> = {
  base: {},
  pastel: {},
  vibrant: {},
};
for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const which = selector!.includes("'vibrant'")
    ? 'vibrant'
    : selector!.includes("'pastel'")
      ? 'pastel'
      : 'base';
  for (const [, name, value] of body!.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    blocks[which][name!] = value!.trim();
  }
}

/** A token's raw value in a theme (theme block first, then the shared block). */
function raw(name: string, theme: ThemeName): string {
  const value = blocks[theme][name] ?? blocks.base[name];
  if (value === undefined) throw new Error(`Token --${name} not found (${theme})`);
  return value;
}

/** Every #hex colour a token uses, following var(--other) references. */
function hexes(name: string, theme: ThemeName): string[] {
  const value = raw(name, theme);
  const own = value.match(/#[0-9a-fA-F]{6}\b/g) ?? [];
  const refs = [...value.matchAll(/var\(--([a-z0-9-]+)\)/g)].flatMap(([, ref]) =>
    hexes(ref!, theme),
  );
  return [...own, ...refs];
}

/** A plain colour token's single #hex value. */
function token(name: string, theme: ThemeName): string {
  const [first] = hexes(name, theme);
  if (!first) throw new Error(`Token --${name} has no #hex colour (${theme})`);
  return first;
}

/** Relative luminance (how bright a colour looks), from the WCAG formula. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** Fails with a helpful message naming the two colours. */
function expectReadable(text: string, background: string, min = 4.5) {
  const ratio = contrast(text, background);
  expect(ratio, `${text} on ${background} is only ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(
    min,
  );
}

/** Is this colour clearly blue? (hue between cyan-blue and indigo, and not almost grey) */
function isBlue(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const chroma = max - Math.min(r, g, b);
  if (chroma < 0.08) return false; // greys and near-whites
  let hue: number;
  if (max === r) hue = 60 * (((g - b) / chroma) % 6);
  else if (max === g) hue = 60 * ((b - r) / chroma + 2);
  else hue = 60 * ((r - g) / chroma + 4);
  if (hue < 0) hue += 360;
  return hue >= 190 && hue <= 250;
}

describe('the two themes', () => {
  it('Vibrant changes the same colour names as Pastel (one central place)', () => {
    // Every Vibrant colour also exists in Pastel, so nothing is "Vibrant only".
    for (const name of Object.keys(blocks.vibrant)) {
      expect(blocks.pastel[name] ?? blocks.base[name], `--${name}`).toBeDefined();
    }
    for (const color of TASK_COLORS) {
      expect(blocks.vibrant[`task-${color}`], color).toBeDefined();
      expect(blocks.vibrant[`task-${color}-label`], color).toBeDefined();
    }
  });

  it('Lemon is soft butter in Pastel and bright yellow in Vibrant', () => {
    expect(token('task-lemon', 'pastel')).toBe('#fef9c3');
    expect(token('task-lemon', 'vibrant')).toBe('#fde047');
    expect(token('pastel-lemon', 'pastel')).toBe('#fef9c3');
    expect(token('pastel-lemon', 'vibrant')).toBe('#fde047');
  });
});

describe.each(['pastel', 'vibrant'] as const)('%s theme', (theme) => {
  const t = (name: string) => token(name, theme);

  describe('badges (WCAG AA ≥ 4.5:1)', () => {
    it('High: white on solid red; Medium: dark brown on light yellow', () => {
      expectReadable(t('priority-high-text'), t('priority-high-bg'));
      expectReadable(t('priority-medium-text'), t('priority-medium-bg'));
    });

    it('Overdue: red text on the white outline pill', () => {
      expectReadable(t('overdue-badge-text'), t('overdue-badge-bg'));
    });

    it('Low: grey text has no fill, so it must be readable on white and every task colour', () => {
      for (const background of ['#ffffff', ...TASK_COLORS.map((c) => t(`task-${c}`))]) {
        expectReadable(t('priority-low-text'), background);
      }
    });
  });

  describe('sticky-note task colours: text stays dark and readable', () => {
    it.each(TASK_COLORS)('%s card / list row', (color) => {
      const paper = t(`task-${color}`);
      expectReadable(t('text'), paper); // title
      expectReadable(t('text-body'), paper); // due date, "2 / 4 sub-tasks", "📌 Today: …"
      expectReadable(t('text-muted'), paper);
    });
  });

  describe('pastel shades and page backgrounds', () => {
    const names = ['lilac', 'mint', 'peach', 'pink', 'lemon', 'sky'];

    it('main dark text on every pastel, soft or strong', () => {
      for (const n of names) {
        expectReadable(t('text'), t(`pastel-${n}`));
        expectReadable(t('text'), t(`pastel-${n}-strong`));
      }
    });

    it('dark and grey text on every colour of the Official, Personal and welcome backgrounds', () => {
      for (const bg of ['bg-official', 'bg-personal', 'bg-welcome']) {
        const colours = hexes(bg, theme);
        expect(colours.length, bg).toBeGreaterThanOrEqual(3);
        for (const background of colours) {
          expectReadable(t('text'), background);
          expectReadable(t('text-muted'), background);
        }
      }
    });

    it('purple text on every colour of the Official background', () => {
      for (const background of hexes('bg-official', theme)) {
        expectReadable(t('official'), background);
      }
    });
  });

  describe('Official and Personal accents', () => {
    it('white text on Official buttons, also when hovered, and on Personal', () => {
      expectReadable(t('surface'), t('official'));
      expectReadable(t('surface'), t('official-hover'));
      expectReadable(t('surface'), t('personal'));
    });

    it('accent text on its light fill (category pills, chosen wizard option, popups)', () => {
      expectReadable(t('official'), t('official-soft'));
      expectReadable(t('personal'), t('personal-soft'));
    });

    it('handwriting: the quote and the greeting name on the white header / row', () => {
      expectReadable(t('quote-text'), t('surface'));
      expectReadable(t('official'), t('surface'));
    });
  });

  describe('habit colours and missed days', () => {
    it.each(HABIT_COLORS)('%s: body and grey text on the soft shade, ✓ on the strong one', (n) => {
      expectReadable(t('text-body'), t(`pastel-${n}`));
      expectReadable(t('text-muted'), t(`pastel-${n}`));
      expectReadable(t('text'), t(`pastel-${n}-strong`));
    });

    it('missed days: the red ✗ on its light red square', () => {
      expectReadable(t('missed-text'), t('missed-bg'));
    });
  });

  describe('timer', () => {
    it('white and grey text on the dark timer box; the Running tag', () => {
      expectReadable(t('surface'), t('timer-bg'));
      expectReadable(t('text-subtle'), t('timer-bg'));
      expectReadable(t('running-text'), t('running-bg'));
    });
  });

  describe('colour rule: no blue for big areas', () => {
    const bigAreas = [
      'bg-official',
      'bg-personal',
      'bg-welcome',
      'official',
      'official-hover',
      'official-soft',
      'personal',
      'personal-soft',
      'surface',
      'timer-bg',
    ];

    it.each(bigAreas)('--%s has no blue or navy in it', (name) => {
      for (const colour of hexes(name, theme)) {
        expect(isBlue(colour), `--${name} uses ${colour}`).toBe(false);
      }
    });

    it('the Official accent is purple', () => {
      expect(['#4c1d95', '#5b21b6']).toContain(t('official').toLowerCase());
    });
  });
});

describe('the blue check itself', () => {
  it('spots blue and navy, but not purple, teal, white or grey', () => {
    for (const blue of ['#1e3a8a', '#dbeafe', '#7dd3fc', '#2563eb', '#bae6fd']) {
      expect(isBlue(blue), blue).toBe(true);
    }
    for (const other of ['#4c1d95', '#ede9fe', '#ccfbf1', '#ffffff', '#f3f5f9', '#0f766e']) {
      expect(isBlue(other), other).toBe(false);
    }
  });
});

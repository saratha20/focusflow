// Checks that the priority badge colours in tokens.css are readable (WCAG AA: at least 4.5:1).
// If someone changes a colour later and makes it too faint, this test fails.
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CARD_PALETTE } from '../logic/colors';

// Tests run from the project folder, so this finds src/styles/tokens.css.
const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const token = (name: string) => {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`Token --${name} not found`);
  return match[1]!;
};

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

describe('priority badge contrast (WCAG AA ≥ 4.5:1)', () => {
  it('High: white on solid red', () => {
    expect(contrast(token('priority-high-text'), token('priority-high-bg'))).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it('Medium: dark brown on light yellow', () => {
    expect(
      contrast(token('priority-medium-text'), token('priority-medium-bg')),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('Low: grey text has no fill, so it must be readable on white and on every card colour', () => {
    for (const background of ['#ffffff', ...CARD_PALETTE.map((c) => c.bg)]) {
      expect(contrast(token('priority-low-text'), background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('Overdue: red text on the white outline pill', () => {
    expect(contrast(token('overdue-badge-text'), token('overdue-badge-bg'))).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});

describe('pastel backgrounds keep text readable (WCAG AA ≥ 4.5:1)', () => {
  const soft = ['lilac', 'mint', 'peach', 'pink'].map((n) => token(`pastel-${n}`));
  const all = [
    ...soft,
    ...['lilac', 'mint', 'peach', 'pink', 'lemon'].map((n) => token(`pastel-${n}-strong`)),
    token('pastel-lemon'),
  ];

  it('main dark text on every pastel, soft or strong', () => {
    for (const background of all) {
      expect(contrast(token('text'), background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('grey hint text on the soft pastels (used as page backgrounds)', () => {
    for (const background of [...soft, token('pastel-lemon')]) {
      expect(contrast(token('text-muted'), background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('Official colours: deep purple and lavender, no blue (WCAG AA ≥ 4.5:1)', () => {
  // Every #hex inside the Official page background (its lilac / lemon / lavender glows and base).
  const officialBlock = css.slice(css.indexOf('--bg-official:'), css.indexOf('--bg-personal:'));
  const officialBackground = [
    ...(officialBlock.match(/#[0-9a-fA-F]{6}/g) ?? []),
    token('pastel-lilac'),
  ];

  it('is purple, not the old navy or sky blue', () => {
    expect(token('official').toLowerCase()).toBe('#4c1d95');
    expect(token('official-soft').toLowerCase()).toBe('#ede9fe');
    expect(css).not.toMatch(/sky/);
    expect(css).not.toMatch(/#1e3a8a|#dbeafe|#bae6fd|#7dd3fc/i);
  });

  it('white text on Official buttons, also when hovered', () => {
    expect(contrast(token('surface'), token('official'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('surface'), token('official-hover'))).toBeGreaterThanOrEqual(4.5);
  });

  it('purple text on the light lavender fills (Official pill, chosen wizard option, popups)', () => {
    expect(contrast(token('official'), token('official-soft'))).toBeGreaterThanOrEqual(4.5);
  });

  it('dark, grey and purple text on every colour of the Official page background', () => {
    expect(officialBackground.length).toBeGreaterThanOrEqual(4);
    for (const background of officialBackground) {
      expect(contrast(token('text'), background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('text-muted'), background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('official'), background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('handwriting: header quote and greeting name (WCAG AA ≥ 4.5:1)', () => {
  it('soft purple-grey text on the white header', () => {
    expect(contrast(token('quote-text'), token('surface'))).toBeGreaterThanOrEqual(4.5);
  });

  it('the handwritten name in the greeting: deep purple on the white row', () => {
    expect(contrast(token('official'), token('surface'))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('habit colours and missed days (WCAG AA ≥ 4.5:1)', () => {
  const names = ['lemon', 'lilac', 'mint', 'peach', 'pink'];

  it('habit cards: body and grey text on every soft habit colour', () => {
    for (const n of names) {
      expect(contrast(token('text-body'), token(`pastel-${n}`))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('text-muted'), token(`pastel-${n}`))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('done squares: the dark ✓ on every strong habit colour', () => {
    for (const n of names) {
      expect(contrast(token('text'), token(`pastel-${n}-strong`))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('missed days: the red ✗ on its light red square', () => {
    expect(contrast(token('missed-text'), token('missed-bg'))).toBeGreaterThanOrEqual(4.5);
  });
});

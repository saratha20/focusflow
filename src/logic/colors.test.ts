import { describe, expect, it } from 'vitest';
import { FALLBACK_TASK_COLOR, TASK_COLORS, pickColor, toTaskColor } from './colors';

describe('the sticky-note palette', () => {
  it('has the 8 colours in picker order, with no dark "blue"', () => {
    expect(TASK_COLORS).toEqual([
      'lemon',
      'peach',
      'pink',
      'rose',
      'lavender',
      'mint',
      'teal',
      'sky',
    ]);
    expect(TASK_COLORS).not.toContain('blue');
  });
});

describe('pickColor', () => {
  it('always returns a palette colour', () => {
    for (let i = 0; i < 20; i++) {
      expect(TASK_COLORS).toContain(pickColor([]));
    }
  });

  it('never matches the neighbouring card', () => {
    for (const r of [0, 0.2, 0.5, 0.99]) {
      expect(pickColor(['lemon'], () => r)).not.toBe('lemon');
    }
  });

  it('still returns a colour if every colour is taken', () => {
    expect(TASK_COLORS).toContain(pickColor([...TASK_COLORS], () => 0.5));
  });
});

describe('toTaskColor (upgrading old hex colours to names)', () => {
  it('keeps a colour name as it is', () => {
    expect(toTaskColor('peach')).toBe('peach');
  });

  it('maps each old colour to the matching name', () => {
    const old: [string, string, string][] = [
      ['#CCFBF1', '#0D9488', 'teal'],
      ['#E0F2FE', '#0284C7', 'sky'],
      ['#FCE7F3', '#DB2777', 'pink'],
      ['#DBEAFE', '#2563EB', 'sky'], // Blue → Sky
      ['#EDE9FE', '#7C3AED', 'lavender'], // Violet → Lavender
      ['#FFE4E6', '#E11D48', 'rose'],
      ['#DCFCE7', '#16A34A', 'mint'], // Green → Mint
    ];
    for (const [bg, label, name] of old) {
      expect(toTaskColor({ bg, label })).toBe(name);
      expect(toTaskColor({ bg: bg.toLowerCase(), label: label.toLowerCase() })).toBe(name);
    }
  });

  it('uses the label colour when only that one is known', () => {
    expect(toTaskColor({ bg: '#123456', label: '#7c3aed' })).toBe('lavender');
  });

  it('falls back to Lemon for anything unknown', () => {
    expect(toTaskColor({ bg: '#123456', label: '#654321' })).toBe(FALLBACK_TASK_COLOR);
    expect(toTaskColor(undefined)).toBe('lemon');
    expect(toTaskColor('purple')).toBe('lemon');
    expect(toTaskColor(42)).toBe('lemon');
  });
});

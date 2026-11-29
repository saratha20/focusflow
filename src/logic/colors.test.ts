import { describe, expect, it } from 'vitest';
import { CARD_PALETTE, pickColor } from './colors';

describe('pickColor', () => {
  it('always returns a palette colour', () => {
    for (let i = 0; i < 20; i++) {
      expect(CARD_PALETTE).toContainEqual(pickColor([]));
    }
  });

  it('never matches the neighbouring card', () => {
    const neighbour = CARD_PALETTE[0]!;
    for (const r of [0, 0.2, 0.5, 0.99]) {
      expect(pickColor([neighbour], () => r)).not.toEqual(neighbour);
    }
  });

  it('ignores upper/lower case when comparing colours', () => {
    const neighbour = { bg: CARD_PALETTE[0]!.bg.toLowerCase(), label: 'x' };
    expect(pickColor([neighbour], () => 0).bg).not.toBe(CARD_PALETTE[0]!.bg);
  });

  it('still returns a colour if every colour is taken', () => {
    expect(CARD_PALETTE).toContainEqual(pickColor([...CARD_PALETTE], () => 0.5));
  });
});

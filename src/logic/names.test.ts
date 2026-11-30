import { describe, expect, it } from 'vitest';
import { displayName } from './names';

describe('displayName', () => {
  it('capitalises each word', () => {
    expect(displayName('bannishika banerjee')).toBe('Bannishika Banerjee');
    expect(displayName('sara')).toBe('Sara');
  });

  it('leaves the rest of each word as typed', () => {
    expect(displayName('mary McDonald')).toBe('Mary McDonald');
    expect(displayName('ANNA')).toBe('ANNA');
  });

  it('tidies extra spaces', () => {
    expect(displayName('  sara   lee ')).toBe('Sara Lee');
    expect(displayName('')).toBe('');
  });
});

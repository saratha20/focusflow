import { describe, expect, it } from 'vitest';
import { classify, learn, meaningfulWords } from './classifier';

describe('meaningfulWords', () => {
  it('lowercases, removes filler words and short words, and makes words singular', () => {
    expect(meaningfulWords('Prepare the Q4 client Reports!')).toEqual(['client', 'report']);
  });
  it('handles apostrophes and repeated words', () => {
    expect(meaningfulWords("Mom's birthday, mom")).toEqual(['mom', 'birthday']);
  });
  it('turns "groceries" into "grocery"', () => {
    expect(meaningfulWords('groceries')).toEqual(['grocery']);
  });
});

describe('classify with built-in keywords', () => {
  it('detects Official tasks', () => {
    expect(classify('Prepare Q4 client report', {})).toEqual({
      category: 'official',
      confident: true,
    });
    expect(classify('Team meetings', {}).category).toBe('official');
  });

  it('detects Personal tasks', () => {
    expect(classify('Gym: leg day', {})).toEqual({ category: 'personal', confident: true });
    expect(classify('Buy groceries', {}).category).toBe('personal');
  });

  it('asks when nothing matches', () => {
    expect(classify('Fix the bike', {})).toEqual({ category: null, confident: false });
  });

  it('asks when words from both sides match', () => {
    expect(classify('Email mom', {}).confident).toBe(false);
  });
});

describe('learning from answers', () => {
  it('auto-classifies a similar task after the user answers once', () => {
    expect(classify('Book dentist appointment', {}).confident).toBe(false);

    const memory = learn('Book dentist appointment', 'personal', {});
    expect(classify('Dentist check-up', memory)).toEqual({
      category: 'personal',
      confident: true,
    });
  });

  it('does not change the old memory object', () => {
    const before = {};
    learn('Book dentist', 'personal', before);
    expect(before).toEqual({});
  });

  it('counts votes per word', () => {
    let memory = learn('Plan budget', 'official', {});
    memory = learn('Plan budget', 'official', memory);
    memory = learn('Budget for holiday', 'personal', memory);
    expect(memory.budget).toEqual({ personal: 1, official: 2 });
    expect(classify('Budget sheet', memory).category).toBe('official');
  });

  it('treats a word with equal votes as unknown', () => {
    let memory = learn('Plan trip', 'official', {});
    memory = learn('Plan trip', 'personal', memory);
    expect(classify('Trip', memory)).toEqual({ category: null, confident: false });
  });

  it('lets a built-in keyword win over a single learned word', () => {
    const memory = learn('Visit warehouse', 'official', {}); // learns "visit" as official
    expect(classify('Visit mom', memory)).toEqual({ category: 'personal', confident: true });
  });

  it('asks when learned words point both ways equally', () => {
    let memory = learn('Dentist', 'personal', {});
    memory = learn('Payroll', 'official', memory);
    expect(classify('Dentist payroll form', memory).confident).toBe(false);
  });
});

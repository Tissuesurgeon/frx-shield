import { describe, it, expect } from 'vitest';
import { scoreToThreatLevel } from '@frx-shield/shared';

describe('risk scoring', () => {
  it('maps scores to threat levels', () => {
    expect(scoreToThreatLevel(2)).toBe('LOW');
    expect(scoreToThreatLevel(5)).toBe('MEDIUM');
    expect(scoreToThreatLevel(9)).toBe('HIGH');
  });
});

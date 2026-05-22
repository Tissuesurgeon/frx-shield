import { describe, expect, it } from 'vitest';
import { scoreToThreatLevel, RISK_WEIGHTS, VeniceRiskResponseSchema } from '../index.js';

describe('shared risk utilities', () => {
  it('computes threat bands', () => {
    expect(scoreToThreatLevel(2)).toBe('LOW');
    expect(scoreToThreatLevel(5)).toBe('MEDIUM');
    expect(scoreToThreatLevel(8)).toBe('HIGH');
  });

  it('defines expected weights', () => {
    expect(RISK_WEIGHTS.INFINITE_APPROVAL).toBe(4);
  });

  it('validates venice schema', () => {
    const result = VeniceRiskResponseSchema.safeParse({
      riskScore: 9,
      threatLevel: 'HIGH',
      humanExplanation: 'Infinite approval to unknown contract',
      assetImpact: 'Full USDC balance at risk',
      recommendedAction: 'CANCEL',
    });
    expect(result.success).toBe(true);
  });
});

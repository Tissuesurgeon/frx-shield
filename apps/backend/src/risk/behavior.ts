import { eq } from 'drizzle-orm';
import { RISK_WEIGHTS } from '@frx-shield/shared';
import type { Database } from '../db/index.js';
import { behaviorProfiles } from '../db/schema.js';

export interface BehaviorResult {
  scoreBonus: number;
  message?: string;
}

export async function analyzeBehavior(
  db: Database,
  walletAddress: string,
  targetContract: string,
  approvalAmount?: string,
  chainId = 11155111,
): Promise<BehaviorResult> {
  const normalized = walletAddress.toLowerCase();
  const [profile] = await db
    .select()
    .from(behaviorProfiles)
    .where(eq(behaviorProfiles.walletAddress, normalized))
    .limit(1);

  if (!profile) {
    await db.insert(behaviorProfiles).values({
      walletAddress: normalized,
      commonProtocols: [targetContract.toLowerCase()],
      avgApprovalAmount: approvalAmount ?? '0',
      txFrequencyPerDay: 1,
      usualChainIds: [chainId],
    });
    return { scoreBonus: 0 };
  }

  const protocols = profile.commonProtocols ?? [];
  const isKnown = protocols.includes(targetContract.toLowerCase());

  if (!isKnown) {
    return {
      scoreBonus: RISK_WEIGHTS.ABNORMAL_BEHAVIOR,
      message: 'This transaction deviates from your normal wallet behavior.',
    };
  }

  if (approvalAmount && profile.avgApprovalAmount) {
    const current = BigInt(approvalAmount);
    const avg = BigInt(profile.avgApprovalAmount || '0');
    if (avg > 0n && current > avg * 10n) {
      return {
        scoreBonus: 2,
        message: 'Approval amount exceeds your typical pattern.',
      };
    }
  }

  return { scoreBonus: 0 };
}

export async function recordBehavior(
  db: Database,
  walletAddress: string,
  targetContract: string,
  approvalAmount?: string,
) {
  const normalized = walletAddress.toLowerCase();
  const [profile] = await db
    .select()
    .from(behaviorProfiles)
    .where(eq(behaviorProfiles.walletAddress, normalized))
    .limit(1);

  if (!profile) return;

  const protocols = new Set(profile.commonProtocols ?? []);
  protocols.add(targetContract.toLowerCase());

  await db
    .update(behaviorProfiles)
    .set({
      commonProtocols: [...protocols],
      avgApprovalAmount: approvalAmount ?? profile.avgApprovalAmount,
      txFrequencyPerDay: (profile.txFrequencyPerDay ?? 0) + 1,
      updatedAt: new Date(),
    })
    .where(eq(behaviorProfiles.walletAddress, normalized));
}

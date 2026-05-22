import { Queue, Worker, type ConnectionOptions } from 'bullmq';
import { eq } from 'drizzle-orm';
import type { Hex, PublicClient } from 'viem';
import { scoreToThreatLevel, TX_STATUS } from '@frx-shield/shared';
import type { Database } from '../db/index.js';
import { pendingTransactions, riskAssessments, securityEvents, telegramLinks } from '../db/schema.js';
import { runDeterministicChecks, mergeScores } from '../risk/deterministic.js';
import { analyzeBehavior } from '../risk/behavior.js';
import { analyzeWithVenice } from '../ai/venice.js';
import type { Env } from '../config/env.js';
import type { RelayerService } from '../services/relayer/oneshot.js';
import type { TelegramBotService } from '../bot/telegram.js';
import type { UserOpGatewayService } from '../services/userop-gateway.js';
import { emitQueueUpdate, emitRiskResult } from '../ws/socket.js';
import { RISK_QUEUE, HELD_RISK_QUEUE, RELEASE_QUEUE } from './queues.js';

export function createQueues(connection: ConnectionOptions) {
  return {
    riskQueue: new Queue(RISK_QUEUE, { connection }),
    heldRiskQueue: new Queue(HELD_RISK_QUEUE, { connection }),
    releaseQueue: new Queue(RELEASE_QUEUE, { connection }),
  };
}

export function startRiskWorker(
  connection: ConnectionOptions,
  deps: {
    db: Database;
    env: Env;
    client: PublicClient;
    relayer: RelayerService;
    telegram: TelegramBotService;
    userOpGateway: UserOpGatewayService;
  },
) {
  return new Worker(
    RISK_QUEUE,
    async (job) => {
      const { pendingId, walletAddress, targetContract, callData, tokenName, userOpHash } = job.data as {
        pendingId: string;
        walletAddress: string;
        targetContract: string;
        callData: Hex;
        tokenName?: string;
        userOpHash?: string;
      };

      const [tx] = await deps.db
        .select()
        .from(pendingTransactions)
        .where(eq(pendingTransactions.pendingId, pendingId))
        .limit(1);

      if (!tx) return;

      const deterministic = await runDeterministicChecks(deps.client, {
        targetContract,
        callData,
        walletAddress,
        chainId: deps.env.CHAIN_ID,
      }, deps.env);

      const behavior = await analyzeBehavior(
        deps.db,
        walletAddress,
        targetContract,
        deterministic.approvalAmount,
        deps.env.CHAIN_ID,
      );

      const finalScore = mergeScores(deterministic.score, behavior.scoreBonus);
      const threatLevel = scoreToThreatLevel(finalScore);

      const ai = await analyzeWithVenice(deps.env, {
        callData,
        targetContract,
        tokenName: tokenName ?? deterministic.tokenName,
        approvalAmount: deterministic.approvalAmount,
        findings: deterministic.findings,
        behaviorMessage: behavior.message,
        deterministicScore: finalScore,
      });

      const combinedScore = Math.max(finalScore, ai.riskScore);
      const combinedThreat = scoreToThreatLevel(combinedScore);
      const executableAt = new Date(Date.now() + delayMs(combinedThreat));

      if (deps.env.SHIELD_MODULE_ADDRESS) {
        await deps.relayer.finalizeRisk(pendingId as Hex, combinedScore);
      }

      await deps.db
        .update(pendingTransactions)
        .set({
          riskScore: combinedScore,
          threatLevel: combinedThreat,
          status: TX_STATUS.DELAYED,
          contractVerified: deterministic.contractVerified,
          approvalAmount: deterministic.approvalAmount,
          tokenName: tokenName ?? deterministic.tokenName,
          executableAt,
          updatedAt: new Date(),
        })
        .where(eq(pendingTransactions.pendingId, pendingId));

      await deps.db.insert(riskAssessments).values({
        pendingTransactionId: tx.id,
        deterministicScore: deterministic.score,
        aiScore: ai.riskScore,
        threatLevel: combinedThreat,
        findings: deterministic.findings,
        aiExplanation: ai.humanExplanation,
        assetImpact: ai.assetImpact,
        recommendedAction: ai.recommendedAction,
      });

      await deps.db.insert(securityEvents).values({
        walletAddress: walletAddress.toLowerCase(),
        pendingId,
        eventType: 'RISK_ANALYSIS_COMPLETE',
        message: `Risk analysis complete: ${combinedThreat} (${combinedScore}/10)`,
        metadata: { ai, findings: deterministic.findings, userOpHash },
      });

      const etaSeconds = Math.max(0, Math.floor((executableAt.getTime() - Date.now()) / 1000));

      emitQueueUpdate({
        pendingId,
        status: TX_STATUS.DELAYED,
        riskScore: combinedScore,
        threatLevel: combinedThreat,
        executableAt: executableAt.toISOString(),
        etaSeconds,
        ai,
      });

      emitRiskResult(pendingId, { ai, score: combinedScore, threatLevel: combinedThreat });

      const ownerEoa =
        (await deps.userOpGateway.resolveOwnerEoa(walletAddress)) ?? walletAddress.toLowerCase();

      const [link] = await deps.db
        .select()
        .from(telegramLinks)
        .where(eq(telegramLinks.walletAddress, ownerEoa.toLowerCase()))
        .limit(1);

      const resolvedUserOpHash = userOpHash ?? tx.userOpHash ?? pendingId;

      if (link && resolvedUserOpHash) {
        await deps.telegram.sendShieldAlert(link.telegramChatId, {
          userOpHash: resolvedUserOpHash,
          pendingId,
          walletAddress,
          etaSeconds,
          riskScore: combinedScore,
          threatLevel: combinedThreat,
          findings: deterministic.findings,
          ai,
          behaviorMessage: behavior.message,
          targetContract,
        });
      }
    },
    { connection },
  );
}

export function startReleaseWorker(connection: ConnectionOptions) {
  return new Worker(
    RELEASE_QUEUE,
    async (job) => {
      const { pendingId, etaSeconds } = job.data as { pendingId: string; etaSeconds: number };
      const { emitTimerTick } = await import('../ws/socket.js');
      emitTimerTick(pendingId, etaSeconds);
    },
    { connection },
  );
}

function delayMs(threat: string): number {
  if (threat === 'HIGH') return 120_000;
  if (threat === 'MEDIUM') return 20_000;
  return 0;
}

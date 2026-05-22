import { Queue, Worker, type ConnectionOptions } from 'bullmq';
import { and, eq, inArray } from 'drizzle-orm';
import type { Hex, PublicClient } from 'viem';
import { HELD_TX_STATUS, scoreToThreatLevel } from '@frx-shield/shared';
import type { Database } from '../db/index.js';
import { heldTransactions, securityEvents, telegramLinks } from '../db/schema.js';
import { runDeterministicChecks, mergeScores } from '../risk/deterministic.js';
import { analyzeBehavior } from '../risk/behavior.js';
import { analyzeWithVenice } from '../ai/venice.js';
import type { Env } from '../config/env.js';
import type { TelegramBotService } from '../bot/telegram.js';
import { emitHeldUpdate } from '../ws/socket.js';
import { HELD_RISK_QUEUE } from './queues.js';

export function startHeldRiskWorker(
  connection: ConnectionOptions,
  deps: {
    db: Database;
    env: Env;
    client: PublicClient;
    telegram: TelegramBotService;
  },
) {
  return new Worker(
    HELD_RISK_QUEUE,
    async (job) => {
      const { txHash, walletAddress, toAddress, callData } = job.data as {
        txHash: string;
        walletAddress: string;
        toAddress?: string;
        callData?: Hex;
      };

      const [row] = await deps.db
        .select()
        .from(heldTransactions)
        .where(eq(heldTransactions.txHash, txHash))
        .limit(1);

      if (!row || row.status === HELD_TX_STATUS.DENIED || row.status === HELD_TX_STATUS.BROADCAST) {
        return;
      }

      const targetContract = toAddress ?? '0x0000000000000000000000000000000000000000';
      const data = (callData ?? '0x') as Hex;

      const deterministic = await runDeterministicChecks(
        deps.client,
        {
          targetContract,
          callData: data,
          walletAddress,
          chainId: deps.env.CHAIN_ID,
        },
        deps.env,
      );

      const behavior = await analyzeBehavior(
        deps.db,
        walletAddress,
        targetContract,
        deterministic.approvalAmount,
        deps.env.CHAIN_ID,
      );

      const finalScore = mergeScores(deterministic.score, behavior.scoreBonus);

      const ai = await analyzeWithVenice(deps.env, {
        callData: data,
        targetContract,
        tokenName: deterministic.tokenName,
        approvalAmount: deterministic.approvalAmount,
        findings: deterministic.findings,
        behaviorMessage: behavior.message,
        deterministicScore: finalScore,
      });

      const combinedScore = Math.max(finalScore, ai.riskScore);
      const combinedThreatFinal = scoreToThreatLevel(combinedScore);

      const [updated] = await deps.db
        .update(heldTransactions)
        .set({
          riskScore: combinedScore,
          threatLevel: combinedThreatFinal,
          status: HELD_TX_STATUS.HELD,
          findings: deterministic.findings,
          aiExplanation: ai.humanExplanation,
          assetImpact: ai.assetImpact,
          recommendedAction: ai.recommendedAction,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(heldTransactions.txHash, txHash),
            eq(heldTransactions.status, HELD_TX_STATUS.ANALYZING),
          ),
        )
        .returning();

      if (!updated) {
        return;
      }

      await deps.db.insert(securityEvents).values({
        walletAddress: walletAddress.toLowerCase(),
        eventType: 'EOA_RISK_ANALYSIS_COMPLETE',
        message: `EOA tx risk: ${combinedThreatFinal} (${combinedScore}/10)`,
        metadata: { txHash, ai, findings: deterministic.findings },
      });

      emitHeldUpdate({
        txHash,
        walletAddress,
        status: HELD_TX_STATUS.HELD,
        riskScore: combinedScore,
        threatLevel: combinedThreatFinal,
      });

      const [latest] = await deps.db
        .select()
        .from(heldTransactions)
        .where(eq(heldTransactions.txHash, txHash))
        .limit(1);

      if (
        !latest ||
        latest.status === HELD_TX_STATUS.DENIED ||
        latest.status === HELD_TX_STATUS.BROADCAST
      ) {
        return;
      }

      const [link] = await deps.db
        .select()
        .from(telegramLinks)
        .where(eq(telegramLinks.walletAddress, walletAddress.toLowerCase()))
        .limit(1);

      if (link) {
        await deps.telegram.sendHeldAlert(link.telegramChatId, {
          txHash,
          walletAddress,
          riskScore: combinedScore,
          threatLevel: combinedThreatFinal,
          findings: deterministic.findings,
          ai,
          behaviorMessage: behavior.message,
          targetContract: toAddress,
        });
      } else {
        console.warn(`[held-risk] No Telegram link for wallet ${walletAddress}`);
      }
    },
    { connection },
  );
}

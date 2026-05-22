import {
  createPublicClient,
  http,
  webSocket,
  type Hex,
  parseAbiItem,
} from 'viem';
import { eq } from 'drizzle-orm';
import { TX_STATUS } from '@frx-shield/shared';
import type { Env } from '../config/env.js';
import type { Database } from '../db/index.js';
import { getViemChain } from './config.js';
import { pendingTransactions, securityEvents } from '../db/schema.js';
import { emitQueueUpdate, emitKillConfirmation } from '../ws/socket.js';
import { isRegisteredSmartAccount } from '../services/registered-wallets.js';
import type { Queue } from 'bullmq';
import { RISK_QUEUE } from '../workers/queues.js';
import { pendingStorageAbi } from './abis.js';

export function startChainListener(
  env: Env,
  db: Database,
  riskQueue: Queue,
  shieldAddress: Hex,
): { client: ReturnType<typeof createPublicClient>; unwatch: () => void } {
  const chain = getViemChain(env.CHAIN_ID);
  const transport = env.RPC_WS_URL.startsWith('ws')
    ? webSocket(env.RPC_WS_URL)
    : http(env.RPC_HTTP_URL);

  const client = createPublicClient({ chain, transport });
  const storageAddress = env.STORAGE_ADDRESS as Hex | undefined;

  const unwatchQueued = client.watchContractEvent({
    address: shieldAddress,
    abi: [
      parseAbiItem(
        'event TransactionQueued(bytes32 indexed pendingId, address indexed user, address target, bytes32 indexed userOpHash, uint8 provisionalRiskScore, uint256 executableAt, bool isInfiniteApproval)',
      ),
    ],
    onLogs: async (logs) => {
      for (const log of logs) {
        const { pendingId, user, target, userOpHash, executableAt } = log.args as {
          pendingId: Hex;
          user: Hex;
          target: Hex;
          userOpHash: Hex;
          executableAt: bigint;
        };

        const userStr = user.toLowerCase();
        const registered = await isRegisteredSmartAccount(db, userStr);
        if (!registered) continue;

        const pendingIdStr = pendingId.toLowerCase();
        let callData: Hex = '0x';

        if (storageAddress) {
          try {
            const stored = await client.readContract({
              address: storageAddress,
              abi: pendingStorageAbi,
              functionName: 'get',
              args: [pendingId],
            });
            callData = stored.callData as Hex;
          } catch {
            // storage read failed
          }
        }

        await db
          .insert(pendingTransactions)
          .values({
            pendingId: pendingIdStr,
            userOpHash: userOpHash !== '0x0000000000000000000000000000000000000000000000000000000000000000'
              ? userOpHash.toLowerCase()
              : null,
            walletAddress: userStr,
            targetContract: target.toLowerCase(),
            callData,
            status: TX_STATUS.ANALYZING,
            executableAt: new Date(Number(executableAt) * 1000),
          })
          .onConflictDoUpdate({
            target: pendingTransactions.pendingId,
            set: {
              callData,
              status: TX_STATUS.ANALYZING,
              executableAt: new Date(Number(executableAt) * 1000),
              updatedAt: new Date(),
            },
          });

        emitQueueUpdate({ pendingId: pendingIdStr, status: TX_STATUS.ANALYZING });

        await enqueueRiskAnalysis(riskQueue, {
          pendingId: pendingIdStr,
          userOpHash: userOpHash.toLowerCase(),
          walletAddress: userStr,
          targetContract: target.toLowerCase(),
          callData,
        });

        await db.insert(securityEvents).values({
          walletAddress: userStr,
          pendingId: pendingIdStr,
          eventType: 'TRANSACTION_QUEUED',
          message: 'Transaction intercepted and queued for analysis',
        });
      }
    },
  });

  const unwatchInvalidated = client.watchContractEvent({
    address: shieldAddress,
    abi: [parseAbiItem('event TransactionInvalidated(bytes32 indexed pendingId, address indexed user)')],
    onLogs: async (logs) => {
      for (const log of logs) {
        const pendingId = (log.args.pendingId as Hex).toLowerCase();
        await db
          .update(pendingTransactions)
          .set({ status: TX_STATUS.INVALIDATED, updatedAt: new Date() })
          .where(eq(pendingTransactions.pendingId, pendingId));

        emitKillConfirmation(pendingId);
        emitQueueUpdate({ pendingId, status: TX_STATUS.INVALIDATED });
      }
    },
  });

  const unwatchExecuted = client.watchContractEvent({
    address: shieldAddress,
    abi: [
      parseAbiItem('event TransactionExecuted(bytes32 indexed pendingId, address indexed user)'),
      parseAbiItem('event TransactionForceExecuted(bytes32 indexed pendingId, address indexed user)'),
    ],
    onLogs: async (logs) => {
      for (const log of logs) {
        const pendingId = (log.args.pendingId as Hex).toLowerCase();
        const status =
          log.eventName === 'TransactionForceExecuted'
            ? TX_STATUS.FORCE_EXECUTED
            : TX_STATUS.EXECUTED;

        await db
          .update(pendingTransactions)
          .set({ status, updatedAt: new Date() })
          .where(eq(pendingTransactions.pendingId, pendingId));

        emitQueueUpdate({ pendingId, status });
      }
    },
  });

  return { client, unwatch: () => { unwatchQueued(); unwatchInvalidated(); unwatchExecuted(); } };
}

export async function enqueueRiskAnalysis(
  riskQueue: Queue,
  payload: {
    pendingId: string;
    userOpHash?: string;
    walletAddress: string;
    targetContract: string;
    callData: Hex;
    tokenName?: string;
  },
) {
  await riskQueue.add('analyze', payload, { removeOnComplete: true, jobId: `risk-${payload.pendingId}` });
}

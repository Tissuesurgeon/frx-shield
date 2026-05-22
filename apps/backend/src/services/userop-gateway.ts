import { eq } from 'drizzle-orm';
import {
  createPublicClient,
  createWalletClient,
  decodeEventLog,
  http,
  type Hex,
  type Address,
} from 'viem';
import { createBundlerClient } from 'viem/account-abstraction';
import { privateKeyToAccount } from 'viem/accounts';
import { TX_STATUS } from '@frx-shield/shared';
import type { Database } from '../db/index.js';
import { pendingTransactions, securityEvents, walletProfiles } from '../db/schema.js';
import type { Env } from '../config/env.js';
import { getBundlerUrl } from '../config/env.js';
import { getViemChain } from '../chain/config.js';
import { shieldModuleAbi } from '../chain/abis.js';
import type { RelayerService } from './relayer/oneshot.js';
import type { Queue } from 'bullmq';
import { emitQueueUpdate } from '../ws/socket.js';
import { resolveTokenForContract } from '../config/tokens.js';
import { registerSmartAccount } from './registered-wallets.js';

export interface SubmitUserOpInput {
  userOpHash: Hex;
  smartAccountAddress: Address;
  ownerEoaAddress: Address;
  targetContract: Address;
  callData: Hex;
  userOp: Record<string, unknown>;
  tokenName?: string;
}

export class UserOpGatewayService {
  private publicClient;
  private walletClient;
  private bundlerClient;
  private shieldAddress?: Hex;

  constructor(
    private db: Database,
    private env: Env,
    private relayer: RelayerService,
    private riskQueue: Queue,
  ) {
    const chain = getViemChain(env.CHAIN_ID);
    this.publicClient = createPublicClient({ chain, transport: http(env.RPC_HTTP_URL) });
    this.shieldAddress = env.SHIELD_MODULE_ADDRESS as Hex | undefined;

    if (env.RELAYER_PRIVATE_KEY) {
      const account = privateKeyToAccount(env.RELAYER_PRIVATE_KEY as Hex);
      this.walletClient = createWalletClient({
        account,
        chain,
        transport: http(env.RPC_HTTP_URL),
      });
    }

    const bundlerUrl = getBundlerUrl(env);
    if (bundlerUrl) {
      this.bundlerClient = createBundlerClient({
        client: this.publicClient,
        transport: http(bundlerUrl),
      });
    }
  }

  isConfigured(): boolean {
    return Boolean(this.shieldAddress && this.walletClient);
  }

  async submitUserOp(input: SubmitUserOpInput): Promise<{ pendingId: Hex; userOpHash: Hex }> {
    if (!this.shieldAddress || !this.walletClient) {
      throw new Error('Shield module or relayer not configured');
    }

    const sa = input.smartAccountAddress.toLowerCase();
    const userOpHash = input.userOpHash.toLowerCase() as Hex;

    const hash = await this.walletClient.writeContract({
      address: this.shieldAddress,
      abi: shieldModuleAbi,
      functionName: 'enqueue',
      args: [sa as Address, input.targetContract, input.callData, userOpHash],
      chain: getViemChain(this.env.CHAIN_ID),
    });

    const receipt = await this.publicClient.waitForTransactionReceipt({ hash });
    let pendingId: Hex = userOpHash;

    for (const log of receipt.logs) {
      try {
        const decoded = decodeEventLog({
          abi: shieldModuleAbi,
          data: log.data,
          topics: log.topics,
        });
        if (decoded.eventName === 'TransactionQueued') {
          pendingId = decoded.args.pendingId as Hex;
          break;
        }
      } catch {
        // not our event
      }
    }

    await this.db
      .insert(pendingTransactions)
      .values({
        pendingId: pendingId.toLowerCase(),
        userOpHash: userOpHash.toLowerCase(),
        userOpJson: input.userOp,
        walletAddress: sa,
        targetContract: input.targetContract.toLowerCase(),
        callData: input.callData,
        tokenName:
          input.tokenName ?? resolveTokenForContract(this.env, input.targetContract)?.symbol,
        status: TX_STATUS.ANALYZING,
      })
      .onConflictDoUpdate({
        target: pendingTransactions.userOpHash,
        set: {
          callData: input.callData,
          userOpJson: input.userOp,
          status: TX_STATUS.ANALYZING,
          updatedAt: new Date(),
        },
      });

    registerSmartAccount(sa);

    await this.riskQueue.add(
      'analyze',
      {
        pendingId: pendingId.toLowerCase(),
        userOpHash: userOpHash.toLowerCase(),
        walletAddress: sa,
        targetContract: input.targetContract.toLowerCase(),
        callData: input.callData,
        tokenName:
          input.tokenName ?? resolveTokenForContract(this.env, input.targetContract)?.symbol,
      },
      { jobId: `uop-${userOpHash.toLowerCase()}` },
    );

    emitQueueUpdate({ pendingId: pendingId.toLowerCase(), status: TX_STATUS.ANALYZING });

    await this.db.insert(securityEvents).values({
      walletAddress: sa,
      pendingId: pendingId.toLowerCase(),
      eventType: 'USEROP_SUBMITTED',
      message: `UserOperation held for analysis: ${userOpHash}`,
      metadata: { userOpHash, target: input.targetContract },
    });

    return { pendingId, userOpHash };
  }

  async approveExecution(userOpHash: string): Promise<{ ok: true; bundlerHash?: Hex } | { ok: false; error: string }> {
    const normalized = userOpHash.toLowerCase();
    const [row] = await this.db
      .select()
      .from(pendingTransactions)
      .where(eq(pendingTransactions.userOpHash, normalized))
      .limit(1);

    if (!row) return { ok: false, error: 'UserOperation not found' };
    if (row.status === TX_STATUS.INVALIDATED) return { ok: false, error: 'Transaction killed' };
    if (row.status === TX_STATUS.EXECUTED || row.status === TX_STATUS.FORCE_EXECUTED) {
      return { ok: true, bundlerHash: row.txHash as Hex | undefined };
    }

    if (row.executableAt && row.executableAt.getTime() > Date.now()) {
      const eta = Math.ceil((row.executableAt.getTime() - Date.now()) / 1000);
      return { ok: false, error: `Delay active — ${eta}s remaining` };
    }

    if (!this.bundlerClient || !row.userOpJson) {
      if (this.env.MOCK_EXTERNALS) {
        await this.db
          .update(pendingTransactions)
          .set({ status: TX_STATUS.FORCE_EXECUTED, updatedAt: new Date() })
          .where(eq(pendingTransactions.userOpHash, normalized));
        emitQueueUpdate({ pendingId: row.pendingId, status: TX_STATUS.FORCE_EXECUTED });
        return { ok: true };
      }
      return { ok: false, error: 'Bundler not configured' };
    }

    try {
      if (row.pendingId) {
        await this.relayer.releaseExecution(row.pendingId as Hex);
      }

      const userOp = row.userOpJson as Record<string, unknown>;
      const bundlerHash = await this.bundlerClient.sendUserOperation({
        ...userOp,
      } as Parameters<typeof this.bundlerClient.sendUserOperation>[0]);

      await this.db
        .update(pendingTransactions)
        .set({
          status: TX_STATUS.FORCE_EXECUTED,
          txHash: bundlerHash,
          updatedAt: new Date(),
        })
        .where(eq(pendingTransactions.userOpHash, normalized));

      emitQueueUpdate({ pendingId: row.pendingId, status: TX_STATUS.FORCE_EXECUTED, txHash: bundlerHash });
      return { ok: true, bundlerHash };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Bundler submission failed' };
    }
  }

  async killTransaction(userOpHash: string): Promise<{ ok: true } | { ok: false; error: string }> {
    const normalized = userOpHash.toLowerCase();
    const [row] = await this.db
      .select()
      .from(pendingTransactions)
      .where(eq(pendingTransactions.userOpHash, normalized))
      .limit(1);

    if (!row) return { ok: false, error: 'UserOperation not found' };

    await this.relayer.invalidate(row.pendingId as Hex);

    await this.db
      .update(pendingTransactions)
      .set({ status: TX_STATUS.INVALIDATED, updatedAt: new Date() })
      .where(eq(pendingTransactions.userOpHash, normalized));

    emitQueueUpdate({ pendingId: row.pendingId, status: TX_STATUS.INVALIDATED });
    return { ok: true };
  }

  async resolveOwnerEoa(smartAccountAddress: string): Promise<string | null> {
    const [profile] = await this.db
      .select()
      .from(walletProfiles)
      .where(eq(walletProfiles.smartAccountAddress, smartAccountAddress.toLowerCase()))
      .limit(1);
    return profile?.ownerEoaAddress ?? profile?.address ?? null;
  }
}

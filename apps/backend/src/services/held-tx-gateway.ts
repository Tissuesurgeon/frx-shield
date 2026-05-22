import { and, eq, inArray } from 'drizzle-orm';
import { createPublicClient, http, keccak256, parseTransaction, type Address, type Hex } from 'viem';
import type { Database } from '../db/index.js';
import { heldTransactions, securityEvents } from '../db/schema.js';
import type { Env } from '../config/env.js';
import { getViemChain } from '../chain/config.js';
import { HELD_TX_STATUS } from '@frx-shield/shared';
import type { Queue } from 'bullmq';
import { emitHeldUpdate } from '../ws/socket.js';

export interface HoldEoaTxInput {
  rawTx: Hex;
  walletAddress: string;
  toAddress?: string;
  callData?: Hex;
  value?: bigint;
  nonce?: number;
}

export class HeldTxGatewayService {
  private publicClient;

  constructor(
    private db: Database,
    private env: Env,
    private heldRiskQueue: Queue,
  ) {
    const chain = getViemChain(env.CHAIN_ID);
    this.publicClient = createPublicClient({ chain, transport: http(env.RPC_HTTP_URL) });
  }

  async holdTransaction(input: HoldEoaTxInput): Promise<{ txHash: Hex; held: true }> {
    const txHash = keccak256(input.rawTx);
    const normalized = txHash.toLowerCase();
    const wallet = input.walletAddress.toLowerCase();

    const [existing] = await this.db
      .select()
      .from(heldTransactions)
      .where(eq(heldTransactions.txHash, normalized))
      .limit(1);

    if (
      existing &&
      [HELD_TX_STATUS.DENIED, HELD_TX_STATUS.BROADCAST, HELD_TX_STATUS.FAILED].includes(
        existing.status as typeof HELD_TX_STATUS.DENIED,
      )
    ) {
      return { txHash, held: true };
    }

    if (existing) {
      await this.db
        .update(heldTransactions)
        .set({
          rawTx: input.rawTx,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(heldTransactions.txHash, normalized),
            inArray(heldTransactions.status, [
              HELD_TX_STATUS.ANALYZING,
              HELD_TX_STATUS.HELD,
            ]),
          ),
        );
    } else {
      await this.db.insert(heldTransactions).values({
        txHash: normalized,
        rawTx: input.rawTx,
        walletAddress: wallet,
        toAddress: input.toAddress?.toLowerCase(),
        callData: input.callData,
        value: (input.value ?? 0n).toString(),
        nonce: input.nonce,
        status: HELD_TX_STATUS.ANALYZING,
      });
    }

    if (!existing || existing.status === HELD_TX_STATUS.ANALYZING) {
      await this.heldRiskQueue.add(
        'analyze-held',
        {
          txHash: normalized,
          walletAddress: wallet,
          toAddress: input.toAddress?.toLowerCase(),
          callData: input.callData,
        },
        { jobId: `held-${normalized}` },
      );

      emitHeldUpdate({
        txHash: normalized,
        walletAddress: wallet,
        status: HELD_TX_STATUS.ANALYZING,
      });
    } else if (existing) {
      emitHeldUpdate({
        txHash: normalized,
        walletAddress: wallet,
        status: existing.status,
      });
    }

    if (!existing) {
      await this.db.insert(securityEvents).values({
        walletAddress: wallet,
        eventType: 'EOA_TX_HELD',
        message: `EOA transaction held for review (${txHash.slice(0, 14)}…)`,
        metadata: { toAddress: input.toAddress, txHash },
      });
    }

    return { txHash, held: true };
  }

  async approveHeldTx(txHash: string): Promise<
    | { ok: true; broadcastTxHash: Hex; confirmed: boolean }
    | { ok: false; error: string }
  > {
    const normalized = txHash.toLowerCase();
    const [row] = await this.db
      .select()
      .from(heldTransactions)
      .where(eq(heldTransactions.txHash, normalized))
      .limit(1);

    if (!row) return { ok: false, error: 'Held transaction not found' };
    if (row.status === HELD_TX_STATUS.DENIED) return { ok: false, error: 'Transaction was denied' };
    if (row.status === HELD_TX_STATUS.BROADCAST && row.broadcastTxHash) {
      const existingReceipt = await this.publicClient
        .getTransactionReceipt({ hash: row.broadcastTxHash as Hex })
        .catch(() => null);
      if (existingReceipt) {
        return {
          ok: true,
          broadcastTxHash: row.broadcastTxHash as Hex,
          confirmed: existingReceipt.status === 'success',
        };
      }
      // Marked broadcast but never mined — fall through and retry if nonce still valid.
    }

    const parsed = parseTransaction(row.rawTx as Hex);
    const txNonce = row.nonce ?? Number(parsed.nonce ?? 0);
    const chainNonce = await this.publicClient.getTransactionCount({
      address: row.walletAddress as Address,
      blockTag: 'pending',
    });

    if (txNonce !== chainNonce) {
      return {
        ok: false,
        error:
          `Cannot broadcast: this transaction uses nonce ${txNonce}, but Sepolia expects ${chainNonce}. ` +
          'MetaMask advanced its nonce from earlier held attempts. In MetaMask open Settings → Advanced → ' +
          'Clear activity tab data (or Reset account), then submit a new transaction.',
      };
    }

    try {
      const broadcastTxHash = await this.publicClient.sendRawTransaction({
        serializedTransaction: row.rawTx as Hex,
      });

      await this.db
        .update(heldTransactions)
        .set({
          status: HELD_TX_STATUS.BROADCAST,
          broadcastTxHash: broadcastTxHash.toLowerCase(),
          updatedAt: new Date(),
        })
        .where(eq(heldTransactions.txHash, normalized));

      emitHeldUpdate({
        txHash: normalized,
        walletAddress: row.walletAddress,
        status: HELD_TX_STATUS.BROADCAST,
        broadcastTxHash: broadcastTxHash.toLowerCase(),
      });

      let confirmed = false;
      try {
        const receipt = await this.publicClient.waitForTransactionReceipt({
          hash: broadcastTxHash,
          timeout: 90_000,
          pollingInterval: 2_000,
        });
        confirmed = receipt.status === 'success';
        if (receipt.status === 'reverted') {
          await this.db
            .update(heldTransactions)
            .set({ status: HELD_TX_STATUS.FAILED, updatedAt: new Date() })
            .where(eq(heldTransactions.txHash, normalized));

          return { ok: false, error: 'Transaction was broadcast but reverted on chain' };
        }
      } catch {
        // Still in mempool — nonce was valid so it should confirm later.
      }

      await this.db.insert(securityEvents).values({
        walletAddress: row.walletAddress,
        eventType: 'EOA_TX_BROADCAST',
        message: confirmed
          ? 'Held EOA transaction approved, broadcast, and confirmed'
          : 'Held EOA transaction approved and broadcast (confirmation pending)',
        metadata: { txHash: normalized, broadcastTxHash, confirmed },
      });

      return { ok: true, broadcastTxHash, confirmed };
    } catch (err) {
      await this.db
        .update(heldTransactions)
        .set({ status: HELD_TX_STATUS.FAILED, updatedAt: new Date() })
        .where(eq(heldTransactions.txHash, normalized));

      return { ok: false, error: err instanceof Error ? err.message : 'Broadcast failed' };
    }
  }

  async denyHeldTx(txHash: string): Promise<{ ok: true } | { ok: false; error: string }> {
    const normalized = txHash.toLowerCase();
    const [row] = await this.db
      .select()
      .from(heldTransactions)
      .where(eq(heldTransactions.txHash, normalized))
      .limit(1);

    if (!row) return { ok: false, error: 'Held transaction not found' };
    if (row.status === HELD_TX_STATUS.DENIED) return { ok: true };
    if (row.status === HELD_TX_STATUS.BROADCAST) {
      return { ok: false, error: 'Transaction was already broadcast' };
    }
    if (
      ![HELD_TX_STATUS.ANALYZING, HELD_TX_STATUS.HELD].includes(
        row.status as typeof HELD_TX_STATUS.HELD,
      )
    ) {
      return { ok: false, error: `Cannot deny transaction in status: ${row.status}` };
    }

    const [updated] = await this.db
      .update(heldTransactions)
      .set({ status: HELD_TX_STATUS.DENIED, updatedAt: new Date() })
      .where(
        and(
          eq(heldTransactions.txHash, normalized),
          inArray(heldTransactions.status, [HELD_TX_STATUS.ANALYZING, HELD_TX_STATUS.HELD]),
        ),
      )
      .returning();

    if (!updated) {
      return { ok: false, error: 'Transaction was already resolved' };
    }

    const job = await this.heldRiskQueue.getJob(`held-${normalized}`);
    if (job) {
      await job.remove().catch(() => undefined);
    }

    emitHeldUpdate({ txHash: normalized, walletAddress: row.walletAddress, status: HELD_TX_STATUS.DENIED });

    await this.db.insert(securityEvents).values({
      walletAddress: row.walletAddress,
      eventType: 'EOA_TX_DENIED',
      message: 'Held EOA transaction denied — not broadcast',
      metadata: { txHash: normalized },
    });

    return { ok: true };
  }
}

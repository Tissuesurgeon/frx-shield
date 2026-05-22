import { parseTransaction, type Hex } from 'viem';
import { eq } from 'drizzle-orm';
import { HELD_TX_STATUS } from '@frx-shield/shared';
import type { Database } from '../db/index.js';
import { heldTransactions } from '../db/schema.js';

/** MetaMask-visible pending tx while FRX holds it (not yet on chain). */
export function formatHeldTxForRpc(rawTx: Hex, txHash: string, walletAddress: string) {
  const tx = parseTransaction(rawTx);
  const base = {
    blockHash: null,
    blockNumber: null,
    hash: txHash,
    from: walletAddress,
    to: tx.to ?? null,
    input: tx.data ?? '0x',
    nonce: `0x${Number(tx.nonce ?? 0).toString(16)}`,
    value: `0x${(tx.value ?? 0n).toString(16)}`,
    gas: `0x${(tx.gas ?? 0n).toString(16)}`,
    transactionIndex: null,
  };

  if (tx.type === 'eip1559') {
    return {
      ...base,
      type: '0x2',
      chainId: `0x${Number(tx.chainId).toString(16)}`,
      maxFeePerGas: `0x${tx.maxFeePerGas.toString(16)}`,
      maxPriorityFeePerGas: `0x${tx.maxPriorityFeePerGas.toString(16)}`,
      accessList: tx.accessList ?? [],
    };
  }

  return {
    ...base,
    type: `0x${Number(tx.type ?? 0).toString(16)}`,
    gasPrice: tx.gasPrice ? `0x${tx.gasPrice.toString(16)}` : undefined,
    chainId: tx.chainId != null ? `0x${Number(tx.chainId).toString(16)}` : undefined,
  };
}

export async function lookupHeldTxForRpc(db: Database, txHash: string) {
  const normalized = txHash.toLowerCase();
  const [row] = await db
    .select()
    .from(heldTransactions)
    .where(eq(heldTransactions.txHash, normalized))
    .limit(1);

  if (!row) return null;

  return {
    txHash: normalized,
    walletAddress: row.walletAddress,
    status: row.status,
    rawTx: row.rawTx as Hex,
    hideFromRpc: [HELD_TX_STATUS.DENIED, HELD_TX_STATUS.FAILED].includes(
      row.status as typeof HELD_TX_STATUS.DENIED,
    ),
    showAsPending: [HELD_TX_STATUS.ANALYZING, HELD_TX_STATUS.HELD].includes(
      row.status as typeof HELD_TX_STATUS.HELD,
    ),
  };
}

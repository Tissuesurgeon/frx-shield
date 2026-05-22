'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Loader2, ShieldAlert } from 'lucide-react';
import type { HeldTransaction } from '@/lib/api';
import { approveHeldTransaction, denyHeldTransaction } from '@/lib/api';
import { cancelMetaMaskPendingTx } from '@/lib/metamask';
import { cn, shortenAddress, threatClass } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface HeldTransactionCardProps {
  tx: HeldTransaction;
  walletAddress: string;
  onAction: () => void;
}

const threatBadge = {
  HIGH: 'danger' as const,
  MEDIUM: 'warning' as const,
  LOW: 'success' as const,
};

export function HeldTransactionCard({ tx, walletAddress, onAction }: HeldTransactionCardProps) {
  const [loading, setLoading] = useState<'approve' | 'deny' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleApprove = async () => {
    setLoading('approve');
    setError(null);
    setSuccess(null);
    try {
      const result = await approveHeldTransaction(tx.txHash, walletAddress);
      setSuccess(
        result.confirmed
          ? `Confirmed on Sepolia · ${shortenAddress(result.broadcastTxHash)}`
          : `Submitted to mempool · ${shortenAddress(result.broadcastTxHash)}`,
      );
      onAction();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approve failed');
    } finally {
      setLoading(null);
    }
  };

  const handleDeny = async () => {
    setLoading('deny');
    setError(null);
    setSuccess(null);
    try {
      await denyHeldTransaction(tx.txHash, walletAddress);
      const cancelled = await cancelMetaMaskPendingTx(tx.txHash);
      onAction();
      if (!cancelled) {
        setSuccess(
          'Transaction rejected in FRX Shield. If MetaMask still shows it as pending, open Activity and cancel it manually.',
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reject failed');
    } finally {
      setLoading(null);
    }
  };

  const canAct = ['held', 'analyzing'].includes(tx.status);
  const isAnalyzing = tx.status === 'analyzing';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="dashboard-stat overflow-hidden rounded-2xl"
    >
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant={threatBadge[tx.threatLevel as keyof typeof threatBadge] ?? 'default'}>
              {tx.threatLevel} RISK
            </Badge>
            <Badge variant="default" className="gap-1 capitalize">
              {isAnalyzing && <Loader2 className="h-3 w-3 animate-spin" />}
              {tx.status}
            </Badge>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/10">
              <ShieldAlert className="h-5 w-5 text-danger" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold tracking-tight">Intercepted EOA transaction</h3>
              <p className="mt-1 font-mono text-xs text-muted">{tx.txHash}</p>
              {tx.toAddress && (
                <p className="mt-1 text-xs text-muted">
                  Contract <span className="font-mono text-foreground">{shortenAddress(tx.toAddress)}</span>
                </p>
              )}
            </div>
          </div>

          {tx.findings?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {tx.findings.map((f) => (
                <span
                  key={f.code}
                  className="rounded-full border border-border/60 bg-surface-0/50 px-2.5 py-1 text-[11px] text-muted"
                >
                  {f.message}
                </span>
              ))}
            </div>
          )}

          {tx.aiExplanation && (
            <p className="mt-4 rounded-xl border border-border/40 bg-surface-0/30 p-3 text-sm leading-relaxed text-muted">
              {tx.aiExplanation}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-border/50 bg-surface-0/40 px-6 py-4 sm:min-w-[120px]">
          <p className={cn('text-4xl font-bold tabular-nums tracking-tight', threatClass(tx.threatLevel))}>
            {tx.riskScore}
          </p>
          <p className="text-xs uppercase tracking-wider text-muted">/ 10 score</p>
        </div>
      </div>

      {canAct && (
        <div className="flex flex-col gap-2 border-t border-border/40 bg-surface-0/20 p-4 sm:flex-row">
          <Button type="button" onClick={handleApprove} disabled={loading !== null} className="flex-1">
            {loading === 'approve' ? 'Broadcasting…' : 'Approve & broadcast'}
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleDeny}
            disabled={loading !== null}
            className="flex-1"
          >
            {loading === 'deny' ? 'Rejecting…' : 'Reject transaction'}
          </Button>
        </div>
      )}

      {(error || success) && (
        <div className="border-t border-border/40 px-4 py-3">
          {error && <p className="text-xs leading-relaxed text-danger">{error}</p>}
          {success && (
            <p className="flex items-center gap-1 text-xs leading-relaxed text-success">
              {success}
              <ArrowUpRight className="h-3 w-3" />
            </p>
          )}
        </div>
      )}

      {tx.status === 'broadcast' && tx.broadcastTxHash && (
        <div className="border-t border-border/40 px-4 py-3 text-xs text-success">
          Broadcast {tx.broadcastTxHash}
        </div>
      )}
    </motion.article>
  );
}

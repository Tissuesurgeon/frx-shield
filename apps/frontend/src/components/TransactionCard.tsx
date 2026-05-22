'use client';

import { motion } from 'framer-motion';
import type { PendingTransactionDto } from '@frx-shield/shared';
import { cn, shortenAddress, threatClass } from '@/lib/utils';
import { useCountdownSynced } from '@/hooks/useShieldQueue';
import { approveTransaction, killTransaction } from '@/lib/api';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface TransactionCardProps {
  tx: PendingTransactionDto & { etaSeconds?: number; userOpHash?: string };
  walletAddress: string;
  onAction: () => void;
}

const threatBadge = {
  HIGH: 'danger' as const,
  MEDIUM: 'warning' as const,
  LOW: 'success' as const,
};

export function TransactionCard({ tx, walletAddress, onAction }: TransactionCardProps) {
  const eta = useCountdownSynced(tx.executableAt, tx.etaSeconds);
  const [loading, setLoading] = useState<'approve' | 'kill' | null>(null);
  const userOpHash = tx.userOpHash ?? tx.pendingId;

  const handleApprove = async () => {
    setLoading('approve');
    try {
      await approveTransaction(userOpHash, walletAddress);
      onAction();
    } finally {
      setLoading(null);
    }
  };

  const handleKill = async () => {
    setLoading('kill');
    try {
      await killTransaction(userOpHash, walletAddress);
      onAction();
    } finally {
      setLoading(null);
    }
  };

  const barColor =
    tx.threatLevel === 'HIGH' ? 'bg-danger' : tx.threatLevel === 'MEDIUM' ? 'bg-warning' : 'bg-success';

  const canAct = !['invalidated', 'executed', 'force_executed'].includes(tx.status);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel glow-border overflow-hidden rounded-2xl"
    >
      <div className={cn('h-1 w-full', barColor)} />
      <div className="p-5">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant={threatBadge[tx.threatLevel as keyof typeof threatBadge] ?? 'default'}>
                {tx.status}
              </Badge>
            </div>
            <h3 className="text-lg font-semibold">{tx.tokenName ?? 'Transaction'} — UserOp</h3>
            <p className="text-xs font-mono text-muted mt-1">{shortenAddress(userOpHash)}</p>
          </div>
          <div className="text-right shrink-0">
            <p className={cn('text-3xl font-bold tabular-nums', threatClass(tx.threatLevel))}>
              {tx.riskScore}/10
            </p>
            <p className={cn('text-xs font-semibold uppercase tracking-wider', threatClass(tx.threatLevel))}>
              {tx.threatLevel}
            </p>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-surface-0/50 p-3">
            <p className="text-xs text-muted">Amount</p>
            <p className="font-mono text-sm mt-0.5">
              {tx.approvalAmount ===
              '115792089237316195423570985008687907853269984665640564039457584007913129639935'
                ? 'INFINITE'
                : tx.approvalAmount ?? '—'}
            </p>
          </div>
          <div className="rounded-lg bg-surface-0/50 p-3">
            <p className="text-xs text-muted">Target</p>
            <p className="font-mono text-sm mt-0.5">{shortenAddress(tx.targetContract)}</p>
          </div>
          <div className="rounded-lg bg-surface-0/50 p-3">
            <p className="text-xs text-muted">Verified</p>
            <p className={tx.contractVerified ? 'text-success' : 'text-danger'}>
              {tx.contractVerified ? 'Yes' : 'Unverified'}
            </p>
          </div>
          <div className="rounded-lg bg-surface-0/50 p-3">
            <p className="text-xs text-muted">Executes in</p>
            <motion.p key={eta} className="font-mono text-warning text-lg font-semibold">
              {eta}s
            </motion.p>
          </div>
        </div>

        {tx.findings?.length > 0 && (
          <ul className="mb-4 space-y-1 text-xs text-muted border-l-2 border-accent/30 pl-3">
            {tx.findings.map((f) => (
              <li key={f.code}>{f.message}</li>
            ))}
          </ul>
        )}

        {tx.aiExplanation && (
          <p className="mb-4 rounded-xl bg-surface-0/50 p-3 text-xs text-muted leading-relaxed">
            {tx.aiExplanation}
          </p>
        )}

        {canAct && (
          <div className="flex gap-3">
            <Button variant="secondary" onClick={handleApprove} disabled={loading !== null || eta > 0} className="flex-1">
              {loading === 'approve' ? 'Approving...' : 'Approve Execution'}
            </Button>
            <Button variant="danger" onClick={handleKill} disabled={loading !== null} className="flex-1">
              {loading === 'kill' ? 'Killing...' : 'Kill Transaction'}
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

'use client';

import { useState } from 'react';
import { Zap } from 'lucide-react';
import type { Address } from 'viem';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { type WalletProfile } from '@/lib/api';
import {
  submitShieldedTokenApprove,
  type ShieldStablecoin,
} from '@/lib/smart-account/submit-shielded-tx';

interface TestTransactionPanelProps {
  profile: WalletProfile | null;
  onSubmitted?: (userOpHash: string) => void;
}

export function TestTransactionPanel({ profile, onSubmitted }: TestTransactionPanelProps) {
  const [loading, setLoading] = useState<ShieldStablecoin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!profile?.smartAccountAddress || !profile.delegationGranted) return null;

  const runApprove = async (token: ShieldStablecoin) => {
    if (!profile.smartAccountAddress || !profile.address) return;
    setLoading(token);
    setError(null);
    setSuccess(null);

    try {
      const userOpHash = await submitShieldedTokenApprove({
        token,
        ownerEoa: profile.address as Address,
        smartAccountAddress: profile.smartAccountAddress as Address,
      });

      setSuccess(`${token} UserOp held by FRX Shield — ${userOpHash.slice(0, 14)}…`);
      onSubmitted?.(userOpHash);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submit failed');
    } finally {
      setLoading(null);
    }
  };

  return (
    <Card glow>
      <div className="mb-3 flex items-center gap-2">
        <Zap className="h-4 w-4 text-accent" />
        <h2 className="font-semibold text-sm">Intercept Test Transaction</h2>
      </div>
      <p className="mb-4 text-xs text-muted leading-relaxed">
        Builds a signed infinite-approval UserOperation and submits it to the FRX gateway (not Pimlico). Use these
        buttons — MetaMask pop-ups alone are not intercepted.
      </p>
      <div className="space-y-2">
        <Button
          type="button"
          onClick={() => runApprove('USDC')}
          disabled={loading !== null}
          className="w-full"
          variant="secondary"
        >
          {loading === 'USDC' ? 'Signing & submitting…' : 'Submit USDC Infinite Approve (HIGH risk)'}
        </Button>
        <Button
          type="button"
          onClick={() => runApprove('USDT')}
          disabled={loading !== null}
          className="w-full"
          variant="secondary"
        >
          {loading === 'USDT' ? 'Signing & submitting…' : 'Submit USDT Infinite Approve (HIGH risk)'}
        </Button>
      </div>
      {success && <p className="mt-2 text-xs text-success">{success}</p>}
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </Card>
  );
}

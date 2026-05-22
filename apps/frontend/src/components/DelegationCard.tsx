'use client';

import { useState } from 'react';
import { Shield, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { delegateWallet, type WalletProfile } from '@/lib/api';
import { requestDelegation } from '@/lib/smart-account/delegation';
import type { Address } from 'viem';

interface DelegationCardProps {
  profile: WalletProfile | null;
  onUpdated?: (profile: WalletProfile) => void;
}

export function DelegationCard({ profile, onUpdated }: DelegationCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!profile?.smartAccountAddress || !profile.address) return null;

  const granted = profile.delegationGranted;

  const handleGrant = async () => {
    setLoading(true);
    setError(null);
    try {
      const { policy } = await requestDelegation(
        profile.address as Address,
        profile.smartAccountAddress as Address,
      );
      const updated = await delegateWallet(profile.address, profile.smartAccountAddress!, policy);
      onUpdated?.(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delegation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card glow>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-accent" />
          <h2 className="font-semibold">ERC-7715 Delegation</h2>
        </div>
        {granted ? (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Active
          </Badge>
        ) : (
          <Badge variant="warning">Required</Badge>
        )}
      </div>

      <p className="mb-4 text-xs text-muted leading-relaxed">
        Grant FRX Shield permission to hold high-risk UserOperations, manage delayed execution, and invalidate
        suspicious transactions on your MetaMask Smart Account.
      </p>

      {!granted && (
        <Button type="button" onClick={handleGrant} disabled={loading} className="w-full">
          {loading ? 'Requesting permission...' : 'Grant FRX Shield Permissions'}
        </Button>
      )}

      {granted && profile.delegationGrantedAt && (
        <p className="text-xs text-success">
          Delegation active since {new Date(profile.delegationGrantedAt).toLocaleString()}
        </p>
      )}

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </Card>
  );
}

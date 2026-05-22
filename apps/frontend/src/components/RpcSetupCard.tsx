'use client';

import { Copy, Network } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SHIELD_RPC_URL } from '@/lib/utils';

export function RpcSetupCard({ compact = false }: { compact?: boolean }) {
  const copyRpc = async () => {
    await navigator.clipboard.writeText(SHIELD_RPC_URL);
  };

  const content = (
    <>
      <div className="mb-3 flex items-center gap-2">
        <Network className="h-4 w-4 text-accent" />
        <h2 className="font-semibold text-sm">{compact ? 'RPC proxy' : 'EOA RPC Setup (required)'}</h2>
      </div>
      <p className="mb-3 text-xs text-muted leading-relaxed">
        Point MetaMask Sepolia to the FRX RPC proxy. Transactions stay pending in MetaMask until you approve or deny
        them here or in Telegram.
      </p>
      <div className="mb-3 rounded-xl border border-border/50 bg-surface-0/40 p-3">
        <p className="mb-1 text-xs text-muted">Custom RPC URL</p>
        <p className="break-all font-mono text-xs text-accent">{SHIELD_RPC_URL}</p>
      </div>
      <Button type="button" variant="secondary" className="w-full" onClick={copyRpc}>
        <Copy className="mr-2 h-3.5 w-3.5" />
        Copy RPC URL
      </Button>
      <ol className="mt-4 space-y-1.5 pl-4 text-xs text-muted list-decimal">
        <li>MetaMask → Sepolia → Edit network → RPC URL → paste above</li>
        <li>Connect wallet on this dashboard (registers your EOA)</li>
        <li>Send a transaction — FRX holds it for review</li>
        <li>Approve to broadcast · Deny to cancel</li>
      </ol>
    </>
  );

  if (compact) return <div>{content}</div>;
  return <Card className="border-accent/30">{content}</Card>;
}

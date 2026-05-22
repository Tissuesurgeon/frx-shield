'use client';

import { AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { SHIELD_RPC_URL } from '@/lib/utils';

export function ShieldInterceptNotice() {
  return (
    <Card className="border-warning/40 bg-warning/10">
      <div className="flex gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-warning">EOA monitoring requires the FRX RPC proxy</p>
          <p className="text-muted leading-relaxed">
            Set MetaMask Sepolia RPC to <code className="text-foreground">{SHIELD_RPC_URL}</code>. Transactions sent
            from your <strong className="text-foreground">owner EOA</strong> through that RPC are held by FRX before
            broadcast. If MetaMask uses a different RPC, transactions bypass the shield.
          </p>
        </div>
      </div>
    </Card>
  );
}

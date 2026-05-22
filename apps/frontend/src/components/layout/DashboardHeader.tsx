'use client';

import Link from 'next/link';
import { Shield, Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { shortenAddress } from '@/lib/utils';

interface DashboardHeaderProps {
  connected?: boolean;
  protectionEnabled?: boolean;
  walletAddress?: string;
}

export function DashboardHeader({
  connected = false,
  protectionEnabled = true,
  walletAddress,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-surface-0/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent/20 to-indigo-500/20 ring-1 ring-accent/30">
            <Shield className="h-5 w-5 text-accent" />
          </div>
          <div>
            <span className="font-semibold tracking-tight">FRX Shield</span>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted">Security console</p>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {walletAddress && (
            <span className="hidden font-mono text-xs text-muted sm:inline">
              {shortenAddress(walletAddress)}
            </span>
          )}
          <Badge variant={protectionEnabled ? 'success' : 'danger'}>
            {protectionEnabled ? 'Shield ON' : 'Shield OFF'}
          </Badge>
          <Badge variant={connected ? 'accent' : 'danger'} className="gap-1">
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {connected ? 'Live' : 'Offline'}
          </Badge>
          <Button variant="ghost" size="sm" href="/">
            Home
          </Button>
        </div>
      </div>
    </header>
  );
}

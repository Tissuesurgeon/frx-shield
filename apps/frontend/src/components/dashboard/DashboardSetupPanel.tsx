'use client';

import { useState } from 'react';
import { MessageSquare, Network, Shield, Wallet, FlaskConical } from 'lucide-react';
import { SmartAccountConnect } from '@/components/SmartAccountConnect';
import { RpcSetupCard } from '@/components/RpcSetupCard';
import { DelegationCard } from '@/components/DelegationCard';
import { TelegramLinkCard } from '@/components/TelegramLinkCard';
import { TestTransactionPanel } from '@/components/TestTransactionPanel';
import type { WalletProfile } from '@/lib/api';
import { cn } from '@/lib/utils';

type TabId = 'wallet' | 'rpc' | 'alerts' | 'advanced';

interface DashboardSetupPanelProps {
  profile: WalletProfile | null;
  walletAddress?: string;
  protectionEnabled: boolean;
  onProfileReady: (profile: WalletProfile) => void;
  onProtectionChange: (enabled: boolean) => void;
  onTestSubmitted: () => void;
}

const tabs: { id: TabId; label: string; icon: typeof Wallet }[] = [
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'rpc', label: 'RPC', icon: Network },
  { id: 'alerts', label: 'Alerts', icon: MessageSquare },
  { id: 'advanced', label: 'Advanced', icon: FlaskConical },
];

export function DashboardSetupPanel({
  profile,
  walletAddress,
  protectionEnabled,
  onProfileReady,
  onProtectionChange,
  onTestSubmitted,
}: DashboardSetupPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>('wallet');

  return (
    <div className="dashboard-panel overflow-hidden">
      <div className="border-b border-border/60 p-4">
        <div className="mb-3 flex items-center gap-2">
          <Shield className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold">Configuration</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                activeTab === id
                  ? 'dashboard-tab-active border'
                  : 'border-transparent text-muted hover:bg-white/5 hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 p-4">
        {activeTab === 'wallet' && (
          <>
            <SmartAccountConnect onProfileReady={onProfileReady} />
            <DelegationCard profile={profile} onUpdated={onProfileReady} />
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border/60 bg-surface-0/40 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">Shield protection</p>
                <p className="text-xs text-muted">Hold and analyze outgoing EOA transactions</p>
              </div>
              <input
                type="checkbox"
                checked={protectionEnabled}
                onChange={(e) => onProtectionChange(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>
          </>
        )}

        {activeTab === 'rpc' && <RpcSetupCard compact />}

        {activeTab === 'alerts' &&
          (walletAddress ? (
            <TelegramLinkCard walletAddress={walletAddress} />
          ) : (
            <p className="text-xs text-muted">Connect your wallet to link Telegram alerts.</p>
          ))}

        {activeTab === 'advanced' && (
          <TestTransactionPanel profile={profile} onSubmitted={onTestSubmitted} />
        )}
      </div>
    </div>
  );
}

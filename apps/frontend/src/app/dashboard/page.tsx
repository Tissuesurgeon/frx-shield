'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAccount } from 'wagmi';
import { AlertTriangle, Inbox, Radio, Shield, Sparkles, Activity } from 'lucide-react';
import { DashboardHeader } from '@/components/layout/DashboardHeader';
import { DashboardStatCard } from '@/components/dashboard/DashboardStatCard';
import { DashboardActivityTimeline } from '@/components/dashboard/DashboardActivityTimeline';
import { DashboardSetupPanel } from '@/components/dashboard/DashboardSetupPanel';
import { HeldTransactionCard } from '@/components/HeldTransactionCard';
import { useHeldQueue } from '@/hooks/useHeldQueue';
import { connectWallet, fetchHeldTransactions, fetchWalletActivity, type WalletProfile } from '@/lib/api';
import { shortenAddress } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const [profile, setProfile] = useState<WalletProfile | null>(null);
  const eoaAddress = profile?.address ?? address ?? undefined;
  const { transactions: heldTxs, connected, setTransactions } = useHeldQueue(eoaAddress);
  const [protectionEnabled, setProtectionEnabled] = useState(true);
  const [events, setEvents] = useState<string[]>([]);

  const handleProfileReady = useCallback((p: WalletProfile) => {
    setProfile(p);
    setProtectionEnabled(p.protectionEnabled);
    setEvents((e) =>
      [p.isNew ? `EOA registered · ${shortenAddress(p.address)}` : `Monitoring resumed`, ...e].slice(0, 10),
    );
  }, []);

  const refresh = useCallback(() => {
    if (!eoaAddress) return;
    fetchHeldTransactions(eoaAddress).then(setTransactions).catch(console.error);
    fetchWalletActivity(eoaAddress)
      .then((rows: Array<{ message?: string; eventType?: string; createdAt?: string }>) => {
        setEvents(
          rows.slice(0, 10).map((row) => {
            const when = row.createdAt ? new Date(row.createdAt).toLocaleTimeString() : '';
            return `${when} · ${row.eventType ?? 'EVENT'} · ${row.message ?? ''}`.trim();
          }),
        );
      })
      .catch(console.error);
  }, [eoaAddress, setTransactions]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const pending = heldTxs.filter((t) => ['held', 'analyzing'].includes(t.status));
  const highRisk = pending.filter((t) => t.threatLevel === 'HIGH').length;
  const mediumRisk = pending.filter((t) => t.threatLevel === 'MEDIUM').length;

  const toggleProtection = async (enabled: boolean) => {
    if (!profile?.address) return;
    setProtectionEnabled(enabled);
    const updated = await connectWallet(
      profile.address,
      profile.chainId,
      profile.smartAccountAddress,
      enabled,
      { notifyTelegram: false },
    );
    setProfile(updated);
  };

  return (
    <div className="dashboard-shell min-h-screen">
      <DashboardHeader
        connected={connected}
        protectionEnabled={protectionEnabled}
        walletAddress={eoaAddress}
      />

      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <section className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-xs text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Real-time EOA firewall
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Security console</h1>
            <p className="mt-2 max-w-xl text-sm text-muted leading-relaxed">
              Review intercepted transactions, approve safe broadcasts, and manage wallet protection from one place.
            </p>
          </div>
          {eoaAddress && (
            <div className="dashboard-panel px-4 py-3 text-sm">
              <p className="text-xs uppercase tracking-wider text-muted">Monitored wallet</p>
              <p className="mt-1 font-mono text-accent">{eoaAddress}</p>
            </div>
          )}
        </section>

        <section className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <DashboardStatCard
            icon={Shield}
            label="Pending review"
            value={pending.length}
            hint="Held in queue"
            tone="warning"
          />
          <DashboardStatCard
            icon={AlertTriangle}
            label="High risk"
            value={highRisk}
            hint="Needs attention"
            tone="danger"
          />
          <DashboardStatCard
            icon={Activity}
            label="Medium risk"
            value={mediumRisk}
            tone="accent"
          />
          <DashboardStatCard
            icon={Radio}
            label="Live sync"
            value={connected ? 'Online' : 'Offline'}
            tone={connected ? 'success' : 'danger'}
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-12">
          <section className="space-y-4 xl:col-span-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Transaction queue</h2>
                <p className="text-xs text-muted">Approve to broadcast · Deny to cancel</p>
              </div>
              <Badge variant={connected ? 'success' : 'warning'}>
                {pending.length} pending
              </Badge>
            </div>

            {!eoaAddress ? (
              <EmptyQueue
                title="Connect your wallet"
                description="Connect MetaMask on Sepolia and configure the FRX RPC proxy to start monitoring."
              />
            ) : pending.length === 0 ? (
              <EmptyQueue
                title="All clear"
                description={`Monitoring ${shortenAddress(eoaAddress)}. Send a transaction via MetaMask to test interception.`}
              />
            ) : (
              <div className="space-y-4">
                {pending.map((tx) => (
                  <HeldTransactionCard
                    key={tx.txHash}
                    tx={tx}
                    walletAddress={eoaAddress}
                    onAction={refresh}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="space-y-4 xl:col-span-4">
            <DashboardSetupPanel
              profile={profile}
              walletAddress={isConnected ? address : undefined}
              protectionEnabled={protectionEnabled}
              onProfileReady={handleProfileReady}
              onProtectionChange={toggleProtection}
              onTestSubmitted={() => {
                refresh();
                setEvents((e) => [`UserOperation submitted`, ...e].slice(0, 10));
              }}
            />
            <DashboardActivityTimeline events={events} />
          </aside>
        </div>
      </main>
    </div>
  );
}

function EmptyQueue({ title, description }: { title: string; description: string }) {
  return (
    <div className="dashboard-panel flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10">
        <Inbox className="h-7 w-7 text-accent" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted leading-relaxed">{description}</p>
    </div>
  );
}

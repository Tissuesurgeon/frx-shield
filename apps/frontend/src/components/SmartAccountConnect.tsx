'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount, useConnect, useConnectors, useDisconnect, useSwitchChain } from 'wagmi';
import { motion } from 'framer-motion';
import { Wallet, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { shortenAddress } from '@/lib/utils';
import { TARGET_CHAIN_ID, TARGET_CHAIN_NAME } from '@/lib/wagmi';
import { connectWallet, fetchWalletProfile, type WalletProfile } from '@/lib/api';
import { connectSmartAccount } from '@/lib/smart-account/onboarding';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface SmartAccountConnectProps {
  onProfileReady?: (profile: WalletProfile) => void;
}

export function SmartAccountConnect({ onProfileReady }: SmartAccountConnectProps) {
  const [mounted, setMounted] = useState(false);
  const [profile, setProfile] = useState<WalletProfile | null>(null);
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const linkingRef = useRef(false);

  const { address, isConnected, chainId } = useAccount();
  const connectors = useConnectors();
  const { connectAsync, isPending, error: connectError, reset } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();

  useEffect(() => {
    setMounted(true);
  }, []);

  const linkWallet = useCallback(
    async (eoa: string, activeChainId: number) => {
      if (linkingRef.current) return;
      linkingRef.current = true;
      setLinking(true);
      setLinkError(null);
      try {
        let smartAccountAddress: string | undefined;
        try {
          const session = await connectSmartAccount(eoa as `0x${string}`);
          if (session.smartAccountAddress.toLowerCase() !== eoa.toLowerCase()) {
            smartAccountAddress = session.smartAccountAddress;
          }
        } catch {
          // Smart account optional — EOA monitoring is active
        }

        const profile = await connectWallet(eoa, activeChainId, smartAccountAddress);
        setProfile(profile);
        onProfileReady?.(profile);
      } catch (err) {
        setLinkError(err instanceof Error ? err.message : 'Failed to register EOA');
      } finally {
        linkingRef.current = false;
        setLinking(false);
      }
    },
    [onProfileReady],
  );

  useEffect(() => {
    if (!isConnected || !address || !chainId || chainId !== TARGET_CHAIN_ID) return;
    if (profile?.address.toLowerCase() === address.toLowerCase()) return;
    linkWallet(address, chainId);
  }, [isConnected, address, chainId, linkWallet, profile?.address]);

  useEffect(() => {
    if (!isConnected || !address) {
      setProfile(null);
      return;
    }
    fetchWalletProfile(address).then((p) => {
      if (p?.smartAccountAddress) {
        setProfile(p);
        onProfileReady?.(p);
      }
    });
  }, [isConnected, address, onProfileReady]);

  const connector = useMemo(
    () =>
      connectors.find((c) => c.id === 'metaMaskSDK' || c.id === 'io.metamask') ??
      connectors.find((c) => c.type === 'injected') ??
      connectors[0],
    [connectors],
  );

  const wrongChain = isConnected && chainId !== TARGET_CHAIN_ID;

  const handleConnect = useCallback(async () => {
    reset();
    if (!connector) return;
    try {
      await connectAsync({ connector });
      await switchChainAsync({ chainId: TARGET_CHAIN_ID }).catch(() => undefined);
    } catch {
      // connectError surfaces message
    }
  }, [connector, connectAsync, reset, switchChainAsync]);

  if (!mounted) {
    return (
      <Card glow>
        <p className="text-sm text-muted">Loading wallet...</p>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card glow>
        <div className="mb-4 flex items-center gap-2">
          <Wallet className="h-5 w-5 text-accent" />
          <h2 className="font-semibold">EOA Wallet</h2>
        </div>

        {!isConnected ? (
          <div className="space-y-3">
            <Button type="button" onClick={handleConnect} disabled={isPending || isSwitching || !connector} className="w-full">
              {isPending || isSwitching ? 'Connecting...' : 'Connect Smart Account'}
            </Button>
            {connectError && <p className="text-xs text-danger">{connectError.message}</p>}
            <p className="text-xs text-muted">
              Sepolia testnet only. Requires MetaMask with Smart Accounts / ERC-7715 support (Flask 13.5+ recommended).
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {linking ? (
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-success" />
              )}
              <Badge variant={profile?.address ? 'success' : 'warning'}>
                {linking ? 'Registering…' : profile?.address ? 'EOA monitored' : 'Registering…'}
              </Badge>
            </div>

            {linkError && <p className="text-xs text-danger">{linkError}</p>}

            {wrongChain && (
              <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
                Switch to {TARGET_CHAIN_NAME} ({TARGET_CHAIN_ID})
                <Button type="button" variant="secondary" size="sm" onClick={() => switchChainAsync({ chainId: TARGET_CHAIN_ID })} className="mt-2 w-full">
                  Switch network
                </Button>
              </div>
            )}

            <div className="rounded-xl bg-surface-0/60 p-3 text-sm space-y-2">
              <p>
                <span className="text-muted">Owner EOA:</span>{' '}
                <span className="font-mono text-success">{shortenAddress(address!)}</span>
                <span className="ml-2 text-xs text-success">(monitored by FRX)</span>
              </p>
              {profile?.smartAccountAddress &&
                profile.smartAccountAddress.toLowerCase() !== profile.address.toLowerCase() && (
                <p>
                  <span className="text-muted">Smart Account:</span>{' '}
                  <span className="font-mono">{shortenAddress(profile.smartAccountAddress)}</span>
                  <span className="ml-2 text-xs text-muted">(optional — UserOp path)</span>
                </p>
              )}
              {profile?.smartAccountAddress &&
                profile.address &&
                profile.smartAccountAddress.toLowerCase() === profile.address.toLowerCase() && (
                  <p className="text-xs text-warning">
                    Smart Account equals owner EOA — use MetaMask Flask for a dedicated smart account, or still use the
                    intercept test button below.
                  </p>
                )}
              {profile?.linkedAt && (
                <p className="text-xs text-muted">Monitoring since {new Date(profile.linkedAt).toLocaleDateString()}</p>
              )}
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => disconnect()} className="w-full">
              Disconnect
            </Button>
          </div>
        )}
      </Card>
    </motion.div>
  );
}

/** @deprecated alias */
export const WalletConnect = SmartAccountConnect;

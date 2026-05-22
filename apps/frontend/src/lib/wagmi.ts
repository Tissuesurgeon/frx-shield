'use client';

import { http, createConfig } from 'wagmi';
import { injected, metaMask } from '@wagmi/connectors';
import { targetChain, TARGET_CHAIN_ID } from '@/lib/chain';

const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? targetChain.rpcUrls.default.http[0];

export const wagmiConfig = createConfig({
  chains: [targetChain],
  connectors: [
    metaMask({
      dappMetadata: {
        name: 'FRX Shield',
        url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
      },
    }),
    injected({ shimDisconnect: true }),
  ],
  transports: {
    [TARGET_CHAIN_ID]: http(rpcUrl),
  },
  ssr: true,
  multiInjectedProviderDiscovery: true,
});

export { TARGET_CHAIN_ID, TARGET_CHAIN_NAME, IS_LOCAL_CHAIN } from '@/lib/chain';

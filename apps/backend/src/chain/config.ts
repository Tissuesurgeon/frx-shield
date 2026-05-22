import { defineChain } from 'viem';
import { foundry, sepolia } from 'viem/chains';
import { CHAIN_IDS } from '@frx-shield/shared';

export function getViemChain(chainId: number) {
  if (chainId === foundry.id) return foundry;
  if (chainId === sepolia.id) return sepolia;

  return defineChain({
    id: chainId,
    name: `Chain ${chainId}`,
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: {
      default: { http: [process.env.RPC_HTTP_URL ?? 'http://127.0.0.1:8545'] },
    },
  });
}

export function isLocalChain(chainId: number): boolean {
  return chainId === CHAIN_IDS.ANVIL;
}

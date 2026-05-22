import { sepolia, foundry, type Chain } from 'wagmi/chains';
import { CHAIN_IDS, getChainName } from '@frx-shield/shared';

export function resolveChain(chainId: number): Chain {
  if (chainId === foundry.id) return foundry;
  if (chainId === sepolia.id) return sepolia;

  return defineCustomChain(chainId);
}

function defineCustomChain(chainId: number): Chain {
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? 'http://127.0.0.1:8545';
  return {
    id: chainId,
    name: getChainName(chainId),
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl] } },
  };
}

export const TARGET_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_CHAIN_ID ?? CHAIN_IDS.SEPOLIA,
);

export const targetChain = resolveChain(TARGET_CHAIN_ID);
export const TARGET_CHAIN_NAME = getChainName(TARGET_CHAIN_ID);
export const IS_LOCAL_CHAIN = TARGET_CHAIN_ID === CHAIN_IDS.ANVIL;

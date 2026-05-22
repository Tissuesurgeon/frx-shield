import { createPublicClient, createWalletClient, custom, http, type Address, type Hex } from 'viem';
import { createBundlerClient } from 'viem/account-abstraction';
import { sepolia } from 'viem/chains';

export const sepoliaClient = createPublicClient({
  chain: sepolia,
  transport: http(process.env.NEXT_PUBLIC_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com'),
});

export const ENTRY_POINT_V07 = '0x0000000071727De22E5E9d8BAf0edAc6f37da032' as Address;

export function createSepoliaBundlerClient() {
  const url = process.env.NEXT_PUBLIC_BUNDLER_RPC_URL;
  if (!url) return null;
  return createBundlerClient({
    client: sepoliaClient,
    transport: http(url),
  });
}

export function createInjectedWalletClient() {
  if (typeof window === 'undefined' || !window.ethereum) return null;
  return createWalletClient({
    chain: sepolia,
    transport: custom(window.ethereum),
  });
}

export async function createInjectedWalletClientWithAccount(ownerEoa?: Address) {
  if (typeof window === 'undefined' || !window.ethereum) return null;

  let account = ownerEoa;
  if (!account) {
    try {
      const accounts = (await window.ethereum.request({
        method: 'eth_requestAccounts',
      })) as string[];
      account = accounts[0] as Address;
    } catch {
      return null;
    }
  }

  return createWalletClient({
    account,
    chain: sepolia,
    transport: custom(window.ethereum),
  });
}

export function encodeUsdcApprove(spender: Address, amount: bigint): Hex {
  const selector = '0x095ea7b3';
  const paddedSpender = spender.slice(2).padStart(64, '0');
  const paddedAmount = amount.toString(16).padStart(64, '0');
  return `${selector}${paddedSpender}${paddedAmount}` as Hex;
}

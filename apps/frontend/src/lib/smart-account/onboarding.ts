'use client';

import { Implementation, toMetaMaskSmartAccount } from '@metamask/smart-accounts-kit';
import type { Address } from 'viem';
import { createInjectedWalletClientWithAccount, sepoliaClient } from './client';

export interface SmartAccountSession {
  ownerEoa: Address;
  smartAccountAddress: Address;
}

/**
 * Connect owner EOA and resolve MetaMask Smart Account address via Smart Accounts Kit.
 * Falls back to wallet_getSmartAccount RPC or owner EOA when kit provisioning is unavailable.
 */
export async function connectSmartAccount(ownerEoa: Address): Promise<SmartAccountSession> {
  let smartAccountAddress = ownerEoa;

  try {
    const walletClient = await createInjectedWalletClientWithAccount(ownerEoa);
    if (walletClient) {
      const smartAccount = await toMetaMaskSmartAccount({
        client: sepoliaClient,
        implementation: Implementation.Hybrid,
        deployParams: [ownerEoa, [], [], []],
        deploySalt: '0x',
        signer: { walletClient: walletClient as never },
      });
      smartAccountAddress = smartAccount.address;
      return { ownerEoa, smartAccountAddress };
    }
  } catch (err) {
    console.warn('[onboarding] Smart Accounts Kit unavailable — trying wallet_getSmartAccount', err);
  }

  try {
    if (typeof window !== 'undefined' && window.ethereum) {
      const sa = (await window.ethereum.request({
        method: 'wallet_getSmartAccount',
        params: [{ account: ownerEoa }],
      })) as { address?: string } | string;
      const resolved = typeof sa === 'string' ? sa : sa?.address;
      if (resolved && /^0x[a-fA-F0-9]{40}$/.test(resolved)) {
        smartAccountAddress = resolved as Address;
      }
    }
  } catch {
    smartAccountAddress = ownerEoa;
  }

  return { ownerEoa, smartAccountAddress };
}

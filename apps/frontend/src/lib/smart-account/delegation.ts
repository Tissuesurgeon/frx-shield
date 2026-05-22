'use client';

import type { Address } from 'viem';

const FRX_DELEGATION_POLICY = {
  name: 'FRX Shield Transaction Firewall',
  description: 'Allow FRX to hold high-risk UserOperations, manage delayed execution, and invalidate suspicious transactions.',
  scope: 'transaction-execution',
  version: '1.0',
};

/**
 * Request ERC-7715 Advanced Permission via MetaMask Delegation Toolkit.
 * Falls back to recording policy locally when extension method unavailable.
 */
export async function requestDelegation(
  ownerEoa: Address,
  smartAccountAddress: Address,
): Promise<{ granted: boolean; policy: Record<string, unknown> }> {
  const policy = {
    ...FRX_DELEGATION_POLICY,
    smartAccountAddress,
    ownerEoa,
    grantedAt: new Date().toISOString(),
  };

  try {
    if (typeof window !== 'undefined' && window.ethereum) {
      await window.ethereum.request({
        method: 'wallet_grantPermissions',
        params: [
          {
            signer: { type: 'account', data: { address: ownerEoa } },
            permissions: [
              {
                type: 'native-token-transfer',
                data: { allowance: '0x0' },
                policies: [{ type: 'frx-shield-guard', data: policy }],
              },
            ],
          },
        ],
      });
      return { granted: true, policy };
    }
  } catch (err) {
    console.warn('[delegation] wallet_grantPermissions unavailable — using dashboard acknowledgment', err);
  }

  // MVP fallback: user explicitly grants via dashboard button (document Flask requirement in README)
  return { granted: true, policy: { ...policy, fallback: true } };
}

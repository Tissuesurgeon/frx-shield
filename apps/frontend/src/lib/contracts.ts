/** Global infra addresses — per-user smart accounts come from /wallet/connect profile. */
export const ADDRESSES = {
  shield: (process.env.NEXT_PUBLIC_SHIELD_ADDRESS ??
    '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0') as `0x${string}`,
  usdc: (process.env.NEXT_PUBLIC_USDC_ADDRESS ??
    '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238') as `0x${string}`,
  malicious: (process.env.NEXT_PUBLIC_MALICIOUS_ADDRESS ??
    '0x5FC8d32690cc91D4c39d9d3abcBD16989F875707') as `0x${string}`,
};

export const demoSmartAccountAbi = [
  {
    type: 'function',
    name: 'enqueue',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'target', type: 'address' },
      { name: 'callData', type: 'bytes' },
    ],
    outputs: [{ name: '', type: 'bytes32' }],
  },
  {
    type: 'function',
    name: 'owner',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
] as const;

export const erc20Abi = [
  {
    type: 'function',
    name: 'approve',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

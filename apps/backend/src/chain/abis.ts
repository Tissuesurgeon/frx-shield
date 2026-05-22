export const shieldModuleAbi = [
  {
    type: 'event',
    name: 'TransactionQueued',
    inputs: [
      { name: 'pendingId', type: 'bytes32', indexed: true },
      { name: 'user', type: 'address', indexed: true },
      { name: 'target', type: 'address', indexed: false },
      { name: 'userOpHash', type: 'bytes32', indexed: true },
      { name: 'provisionalRiskScore', type: 'uint8', indexed: false },
      { name: 'executableAt', type: 'uint256', indexed: false },
      { name: 'isInfiniteApproval', type: 'bool', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'RiskFinalized',
    inputs: [
      { name: 'pendingId', type: 'bytes32', indexed: true },
      { name: 'riskScore', type: 'uint8', indexed: false },
      { name: 'executableAt', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'TransactionExecuted',
    inputs: [
      { name: 'pendingId', type: 'bytes32', indexed: true },
      { name: 'user', type: 'address', indexed: true },
    ],
  },
  {
    type: 'event',
    name: 'TransactionInvalidated',
    inputs: [
      { name: 'pendingId', type: 'bytes32', indexed: true },
      { name: 'user', type: 'address', indexed: true },
    ],
  },
  {
    type: 'event',
    name: 'TransactionForceExecuted',
    inputs: [
      { name: 'pendingId', type: 'bytes32', indexed: true },
      { name: 'user', type: 'address', indexed: true },
    ],
  },
  {
    type: 'function',
    name: 'enqueue',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'user', type: 'address' },
      { name: 'target', type: 'address' },
      { name: 'callData', type: 'bytes' },
      { name: 'userOpHash', type: 'bytes32' },
    ],
    outputs: [{ name: 'pendingId', type: 'bytes32' }],
  },
  {
    type: 'function',
    name: 'releaseExecution',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'pendingId', type: 'bytes32' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'finalizeRisk',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'pendingId', type: 'bytes32' },
      { name: 'riskScore', type: 'uint8' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'invalidate',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'pendingId', type: 'bytes32' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'forceExecute',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'pendingId', type: 'bytes32' }],
    outputs: [],
  },
] as const;

export const pendingStorageAbi = [
  {
    type: 'function',
    name: 'get',
    stateMutability: 'view',
    inputs: [{ name: 'pendingId', type: 'bytes32' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'user', type: 'address' },
          { name: 'target', type: 'address' },
          { name: 'callData', type: 'bytes' },
          { name: 'userOpHash', type: 'bytes32' },
          { name: 'riskScore', type: 'uint8' },
          { name: 'status', type: 'uint8' },
          { name: 'executableAt', type: 'uint256' },
          { name: 'isInfiniteApproval', type: 'bool' },
          { name: 'spender', type: 'address' },
          { name: 'approvalAmount', type: 'uint256' },
        ],
      },
    ],
  },
] as const;

export const smartAccountFactoryAbi = [
  {
    type: 'function',
    name: 'createAccount',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: 'account', type: 'address' }],
  },
  {
    type: 'event',
    name: 'AccountCreated',
    inputs: [
      { name: 'owner', type: 'address', indexed: true },
      { name: 'account', type: 'address', indexed: true },
    ],
  },
] as const;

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
    name: 'invalidate',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'pendingId', type: 'bytes32' }],
    outputs: [],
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
] as const;

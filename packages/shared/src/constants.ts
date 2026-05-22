/** ERC20 approve(address,uint256) selector */
export const APPROVE_SELECTOR = '0x095ea7b3' as const;

export const INFINITE_APPROVAL = 2n ** 256n - 1n;

export const RISK_WEIGHTS = {
  INFINITE_APPROVAL: 4,
  UNVERIFIED_CONTRACT: 3,
  DEPLOYED_UNDER_24H: 2,
  PROXY_CONTRACT: 2,
  ABNORMAL_BEHAVIOR: 3,
  SUSPICIOUS_SELECTOR: 2,
  NEW_CONTRACT: 2,
} as const;

export const RISK_THRESHOLDS = {
  LOW_MAX: 3,
  MEDIUM_MAX: 6,
} as const;

export const DELAY_SECONDS = {
  LOW: 0,
  MEDIUM: 20,
  HIGH: 120,
} as const;

export const TX_STATUS = {
  QUEUED: 'queued',
  ANALYZING: 'analyzing',
  DELAYED: 'delayed',
  EXECUTED: 'executed',
  INVALIDATED: 'invalidated',
  FORCE_EXECUTED: 'force_executed',
} as const;

export const HELD_TX_STATUS = {
  ANALYZING: 'analyzing',
  HELD: 'held',
  APPROVED: 'approved',
  DENIED: 'denied',
  BROADCAST: 'broadcast',
  FAILED: 'failed',
} as const;

export const THREAT_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;

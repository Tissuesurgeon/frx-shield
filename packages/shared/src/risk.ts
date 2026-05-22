import { DELAY_SECONDS, RISK_THRESHOLDS, THREAT_LEVELS } from './constants.js';

export type ThreatLevel = (typeof THREAT_LEVELS)[number];

export function scoreToThreatLevel(score: number): ThreatLevel {
  if (score <= RISK_THRESHOLDS.LOW_MAX) return 'LOW';
  if (score <= RISK_THRESHOLDS.MEDIUM_MAX) return 'MEDIUM';
  return 'HIGH';
}

export function threatLevelToDelaySeconds(level: ThreatLevel): number {
  return DELAY_SECONDS[level];
}

export interface DeterministicFinding {
  code: string;
  message: string;
  weight: number;
}

export interface PendingTransactionDto {
  id: string;
  pendingId: string;
  userOpHash?: string;
  walletAddress: string;
  targetContract: string;
  callData: string;
  tokenName?: string;
  approvalAmount?: string;
  contractVerified: boolean;
  riskScore: number;
  threatLevel: ThreatLevel;
  status: string;
  executableAt: string;
  createdAt: string;
  findings: DeterministicFinding[];
  aiExplanation?: string;
  assetImpact?: string;
  recommendedAction?: string;
}

export interface WalletProfileDto {
  address: string;
  protectionEnabled: boolean;
  telegramLinked: boolean;
  chainId: number;
  linkedAt?: string;
}

export interface HeldTransactionDto {
  id: string;
  txHash: string;
  walletAddress: string;
  toAddress?: string | null;
  callData?: string | null;
  value?: string | null;
  status: string;
  riskScore: number;
  threatLevel: ThreatLevel;
  createdAt: string;
  updatedAt: string;
  findings: DeterministicFinding[];
  aiExplanation?: string;
  assetImpact?: string;
  recommendedAction?: string;
}

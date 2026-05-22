import { z } from 'zod';
import { THREAT_LEVELS } from './constants.js';

export const VeniceRiskResponseSchema = z.object({
  riskScore: z.number().min(0).max(10),
  threatLevel: z.enum(THREAT_LEVELS),
  humanExplanation: z.string().min(1),
  assetImpact: z.string().min(1),
  recommendedAction: z.enum(['CANCEL', 'REVIEW', 'EXECUTE']),
});

export type VeniceRiskResponse = z.infer<typeof VeniceRiskResponseSchema>;

export const WalletConnectSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  smartAccountAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional(),
  chainId: z.number().int().positive(),
  protectionEnabled: z.boolean().optional().default(true),
  notifyTelegram: z.boolean().optional().default(true),
});

export const WalletDelegateSchema = z.object({
  ownerEoaAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  smartAccountAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  delegationPolicy: z.record(z.unknown()).optional(),
});

export const SubmitUserOpSchema = z.object({
  userOpHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  smartAccountAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  ownerEoaAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  targetContract: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  callData: z.string().regex(/^0x[a-fA-F0-9]*$/),
  userOp: z.record(z.unknown()),
  tokenName: z.string().optional(),
});

export const UserOpActionSchema = z.object({
  userOpHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

export const TelegramLinkSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  telegramChatId: z.string().min(1),
  telegramUserId: z.string().min(1).optional(),
});

export const TransactionActionSchema = z.object({
  pendingId: z.string().min(1),
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

export const HeldTransactionActionSchema = z.object({
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

export const EnqueueTransactionSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  targetContract: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  callData: z.string().regex(/^0x[a-fA-F0-9]*$/),
  tokenName: z.string().optional(),
});

export const SocketQueueUpdateSchema = z.object({
  pendingId: z.string(),
  status: z.string(),
  riskScore: z.number().optional(),
  threatLevel: z.enum(THREAT_LEVELS).optional(),
  executableAt: z.string().optional(),
  etaSeconds: z.number().optional(),
  ai: VeniceRiskResponseSchema.optional(),
});

export type SocketQueueUpdate = z.infer<typeof SocketQueueUpdateSchema>;

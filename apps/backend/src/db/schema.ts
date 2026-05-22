import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const walletProfiles = pgTable('wallet_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id)
    .notNull(),
  /** Owner EOA — used for Telegram links */
  address: varchar('address', { length: 42 }).notNull().unique(),
  ownerEoaAddress: varchar('owner_eoa_address', { length: 42 }),
  chainId: integer('chain_id').notNull(),
  protectionEnabled: boolean('protection_enabled').default(true).notNull(),
  /** MetaMask Smart Account address */
  smartAccountAddress: varchar('smart_account_address', { length: 42 }),
  delegationGrantedAt: timestamp('delegation_granted_at'),
  delegationPolicyJson: jsonb('delegation_policy_json').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const pendingTransactions = pgTable('pending_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  pendingId: varchar('pending_id', { length: 66 }).notNull().unique(),
  userOpHash: varchar('user_op_hash', { length: 66 }).unique(),
  userOpJson: jsonb('user_op_json').$type<Record<string, unknown>>(),
  walletAddress: varchar('wallet_address', { length: 42 }).notNull(),
  targetContract: varchar('target_contract', { length: 42 }).notNull(),
  callData: text('call_data').notNull(),
  tokenName: varchar('token_name', { length: 64 }),
  approvalAmount: varchar('approval_amount', { length: 78 }),
  contractVerified: boolean('contract_verified').default(false).notNull(),
  riskScore: integer('risk_score').default(0).notNull(),
  threatLevel: varchar('threat_level', { length: 16 }).default('LOW').notNull(),
  status: varchar('status', { length: 32 }).default('queued').notNull(),
  executableAt: timestamp('executable_at'),
  txHash: varchar('tx_hash', { length: 66 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const riskAssessments = pgTable('risk_assessments', {
  id: uuid('id').defaultRandom().primaryKey(),
  pendingTransactionId: uuid('pending_transaction_id')
    .references(() => pendingTransactions.id)
    .notNull(),
  deterministicScore: integer('deterministic_score').notNull(),
  aiScore: integer('ai_score'),
  threatLevel: varchar('threat_level', { length: 16 }).notNull(),
  findings: jsonb('findings').$type<Array<{ code: string; message: string; weight: number }>>(),
  aiExplanation: text('ai_explanation'),
  assetImpact: text('asset_impact'),
  recommendedAction: varchar('recommended_action', { length: 16 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const telegramLinks = pgTable('telegram_links', {
  id: uuid('id').defaultRandom().primaryKey(),
  walletAddress: varchar('wallet_address', { length: 42 }).notNull().unique(),
  telegramUserId: varchar('telegram_user_id', { length: 64 }).notNull(),
  telegramChatId: varchar('telegram_chat_id', { length: 64 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const behaviorProfiles = pgTable('behavior_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  walletAddress: varchar('wallet_address', { length: 42 }).notNull().unique(),
  commonProtocols: jsonb('common_protocols').$type<string[]>().default([]),
  avgApprovalAmount: varchar('avg_approval_amount', { length: 78 }).default('0'),
  txFrequencyPerDay: integer('tx_frequency_per_day').default(0),
  usualChainIds: jsonb('usual_chain_ids').$type<number[]>().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const heldTransactions = pgTable('held_transactions', {
  /** @deprecated Legacy RPC proxy path — not used in Sepolia Smart Account MVP */
  id: uuid('id').defaultRandom().primaryKey(),
  txHash: varchar('tx_hash', { length: 66 }).notNull().unique(),
  rawTx: text('raw_tx').notNull(),
  walletAddress: varchar('wallet_address', { length: 42 }).notNull(),
  toAddress: varchar('to_address', { length: 42 }),
  callData: text('call_data'),
  value: varchar('value', { length: 78 }).default('0'),
  nonce: integer('nonce'),
  status: varchar('status', { length: 32 }).default('held').notNull(),
  riskScore: integer('risk_score').default(0).notNull(),
  threatLevel: varchar('threat_level', { length: 16 }).default('LOW').notNull(),
  findings: jsonb('findings').$type<Array<{ code: string; message: string; weight: number }>>(),
  aiExplanation: text('ai_explanation'),
  assetImpact: text('asset_impact'),
  recommendedAction: varchar('recommended_action', { length: 16 }),
  broadcastTxHash: varchar('broadcast_tx_hash', { length: 66 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const securityEvents = pgTable('security_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  walletAddress: varchar('wallet_address', { length: 42 }).notNull(),
  pendingId: varchar('pending_id', { length: 66 }),
  eventType: varchar('event_type', { length: 64 }).notNull(),
  message: text('message').notNull(),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

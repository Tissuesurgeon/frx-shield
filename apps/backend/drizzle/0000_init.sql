CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "wallet_profiles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id"),
  "address" varchar(42) NOT NULL UNIQUE,
  "chain_id" integer NOT NULL,
  "protection_enabled" boolean DEFAULT true NOT NULL,
  "smart_account_address" varchar(42),
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "pending_transactions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "pending_id" varchar(66) NOT NULL UNIQUE,
  "wallet_address" varchar(42) NOT NULL,
  "target_contract" varchar(42) NOT NULL,
  "call_data" text NOT NULL,
  "token_name" varchar(64),
  "approval_amount" varchar(78),
  "contract_verified" boolean DEFAULT false NOT NULL,
  "risk_score" integer DEFAULT 0 NOT NULL,
  "threat_level" varchar(16) DEFAULT 'LOW' NOT NULL,
  "status" varchar(32) DEFAULT 'queued' NOT NULL,
  "executable_at" timestamp,
  "tx_hash" varchar(66),
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "risk_assessments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "pending_transaction_id" uuid NOT NULL REFERENCES "pending_transactions"("id"),
  "deterministic_score" integer NOT NULL,
  "ai_score" integer,
  "threat_level" varchar(16) NOT NULL,
  "findings" jsonb,
  "ai_explanation" text,
  "asset_impact" text,
  "recommended_action" varchar(16),
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "telegram_links" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "wallet_address" varchar(42) NOT NULL UNIQUE,
  "telegram_user_id" varchar(64) NOT NULL,
  "telegram_chat_id" varchar(64) NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "behavior_profiles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "wallet_address" varchar(42) NOT NULL UNIQUE,
  "common_protocols" jsonb DEFAULT '[]',
  "avg_approval_amount" varchar(78) DEFAULT '0',
  "tx_frequency_per_day" integer DEFAULT 0,
  "usual_chain_ids" jsonb DEFAULT '[]',
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "security_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "wallet_address" varchar(42) NOT NULL,
  "pending_id" varchar(66),
  "event_type" varchar(64) NOT NULL,
  "message" text NOT NULL,
  "metadata" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL
);

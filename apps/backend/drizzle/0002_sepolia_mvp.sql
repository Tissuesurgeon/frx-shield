ALTER TABLE "wallet_profiles" ADD COLUMN IF NOT EXISTS "owner_eoa_address" varchar(42);
ALTER TABLE "wallet_profiles" ADD COLUMN IF NOT EXISTS "delegation_granted_at" timestamp;
ALTER TABLE "wallet_profiles" ADD COLUMN IF NOT EXISTS "delegation_policy_json" jsonb;

ALTER TABLE "pending_transactions" ADD COLUMN IF NOT EXISTS "user_op_hash" varchar(66);
ALTER TABLE "pending_transactions" ADD COLUMN IF NOT EXISTS "user_op_json" jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS "pending_transactions_user_op_hash_unique" ON "pending_transactions" ("user_op_hash");

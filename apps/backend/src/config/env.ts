import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().default('postgresql://frx:frx@localhost:5433/frx_shield'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  RPC_HTTP_URL: z.string().default('https://ethereum-sepolia-rpc.publicnode.com'),
  RPC_WS_URL: z.string().default(''),
  CHAIN_ID: z.coerce.number().default(11155111),
  SHIELD_MODULE_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional(),
  STORAGE_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional(),
  ENTRY_POINT_ADDRESS: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .default('0x0000000071727De22E5E9d8BAf0edAc6f37da032'),
  BUNDLER_RPC_URL: z.string().optional(),
  PIMLICO_API_KEY: z.string().optional(),
  RELAYER_PRIVATE_KEY: z.string().optional(),
  VENICE_API_KEY: z.string().min(1),
  VENICE_API_URL: z.string().default('https://api.venice.ai/api/v1/chat/completions'),
  TELEGRAM_SERVICE_URL: z.string().default('http://127.0.0.1:4001'),
  ONESHOT_API_KEY: z.string().min(1),
  ONESHOT_API_URL: z.string().default('https://api.1shotapi.com/v1'),
  MOCK_EXTERNALS: z.coerce.boolean().default(false),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
});

export type Env = z.infer<typeof envSchema>;

function normalizePrivateKey(key?: string): string | undefined {
  if (!key?.trim()) return undefined;
  const trimmed = key.trim();
  if (trimmed.startsWith('0x')) return trimmed;
  if (/^[a-fA-F0-9]{64}$/.test(trimmed)) return `0x${trimmed}`;
  return trimmed;
}

export function loadEnv(): Env {
  const parsed = envSchema.parse(process.env);
  return {
    ...parsed,
    RELAYER_PRIVATE_KEY: normalizePrivateKey(parsed.RELAYER_PRIVATE_KEY),
  };
}

export function getBundlerUrl(env: Env): string | undefined {
  if (env.BUNDLER_RPC_URL) return env.BUNDLER_RPC_URL;
  if (env.PIMLICO_API_KEY) {
    return `https://api.pimlico.io/v2/sepolia/rpc?apikey=${env.PIMLICO_API_KEY}`;
  }
  return undefined;
}

/** Comma-separated CORS_ORIGIN plus common local dev hosts for Socket.IO. */
export function getCorsOrigins(env: Env): string[] {
  const fromEnv = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
  const defaults = ['http://localhost:3000', 'http://127.0.0.1:3000'];
  return [...new Set([...fromEnv, ...defaults])];
}

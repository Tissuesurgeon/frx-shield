import { DEFAULT_SEPOLIA_TOKENS, resolveSepoliaToken, type SepoliaToken } from '@frx-shield/shared';
import type { Env } from './env.js';

export function getSepoliaTokens(env: Env): SepoliaToken[] {
  const usdtAddress = process.env.SEPOLIA_USDT_ADDRESS ?? process.env.NEXT_PUBLIC_USDT_ADDRESS;
  const usdcAddress = process.env.SEPOLIA_USDC_ADDRESS ?? process.env.NEXT_PUBLIC_USDC_ADDRESS;

  const tokens = DEFAULT_SEPOLIA_TOKENS.map((token) => ({ ...token }));

  if (usdcAddress) {
    const idx = tokens.findIndex((t) => t.symbol === 'USDC');
    const entry = { symbol: 'USDC', address: usdcAddress, decimals: 6 };
    if (idx >= 0) tokens[idx] = entry;
    else tokens.push(entry);
  }

  if (usdtAddress) {
    const idx = tokens.findIndex((t) => t.symbol === 'USDT');
    const entry = { symbol: 'USDT', address: usdtAddress, decimals: 6 };
    if (idx >= 0) tokens[idx] = entry;
    else tokens.push(entry);
  }

  return tokens;
}

export function resolveTokenForContract(env: Env, contractAddress: string): SepoliaToken | undefined {
  return resolveSepoliaToken(contractAddress, getSepoliaTokens(env));
}

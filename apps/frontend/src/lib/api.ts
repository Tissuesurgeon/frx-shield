import type { PendingTransactionDto } from '@frx-shield/shared';
import { API_BASE } from './utils';

const LAST_WALLET_KEY = 'frx-shield:last-wallet';

export const SEPOLIA_USDC =
  (process.env.NEXT_PUBLIC_USDC_ADDRESS ??
    '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238') as `0x${string}`;

export const SEPOLIA_USDT =
  (process.env.NEXT_PUBLIC_USDT_ADDRESS ??
    '0xaA8E23Fb1079EA71e0a56f48a2aa51851D8433D0') as `0x${string}`;

export const SEPOLIA_WETH =
  (process.env.NEXT_PUBLIC_WETH_ADDRESS ??
    '0x7b79995e5f793A07Bc2c331c0E7cdbb2098bB619') as `0x${string}`;

export const BUNDLER_RPC_URL = process.env.NEXT_PUBLIC_BUNDLER_RPC_URL ?? '';

export function getLastConnectedWallet(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(LAST_WALLET_KEY);
}

export function setLastConnectedWallet(address: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LAST_WALLET_KEY, address.toLowerCase());
}

export interface WalletProfile {
  address: string;
  ownerEoaAddress?: string;
  smartAccountAddress: string | null;
  protectionEnabled: boolean;
  chainId: number;
  telegramLinked: boolean;
  telegramChatId: string | null;
  delegationGranted?: boolean;
  delegationGrantedAt?: string | null;
  linkedAt?: string;
  isNew?: boolean;
}

export interface PendingTransaction extends PendingTransactionDto {
  userOpHash?: string;
  etaSeconds?: number;
}

export interface HeldTransaction {
  id: string;
  txHash: string;
  walletAddress: string;
  toAddress?: string | null;
  callData?: string | null;
  value?: string | null;
  status: string;
  riskScore: number;
  threatLevel: string;
  broadcastTxHash?: string | null;
  createdAt: string;
  updatedAt: string;
  findings: Array<{ code: string; message: string; weight: number }>;
  aiExplanation?: string;
  assetImpact?: string;
  recommendedAction?: string;
}

export async function connectWallet(
  ownerEoa: string,
  chainId: number,
  smartAccountAddress?: string | null,
  protectionEnabled = true,
  options?: { notifyTelegram?: boolean },
): Promise<WalletProfile> {
  const res = await fetch(`${API_BASE}/wallet/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      address: ownerEoa,
      chainId,
      protectionEnabled,
      notifyTelegram: options?.notifyTelegram ?? true,
      ...(smartAccountAddress ? { smartAccountAddress } : {}),
    }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to connect wallet');
  }
  const profile = (await res.json()) as WalletProfile;
  setLastConnectedWallet(ownerEoa);
  return profile;
}

export async function delegateWallet(
  ownerEoaAddress: string,
  smartAccountAddress: string,
  delegationPolicy?: Record<string, unknown>,
): Promise<WalletProfile> {
  const res = await fetch(`${API_BASE}/wallet/delegate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ownerEoaAddress, smartAccountAddress, delegationPolicy }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to grant delegation');
  }
  return res.json();
}

export async function fetchPendingTransactions(smartAccountAddress: string): Promise<PendingTransaction[]> {
  const res = await fetch(`${API_BASE}/transactions/pending?address=${smartAccountAddress}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Failed to fetch pending transactions');
  return res.json();
}

export async function submitUserOperation(payload: {
  userOpHash: string;
  smartAccountAddress: string;
  ownerEoaAddress: string;
  targetContract: string;
  callData: string;
  userOp: Record<string, unknown>;
  tokenName?: string;
}) {
  const res = await fetch(`${API_BASE}/transaction/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to submit UserOperation');
  }
  return res.json();
}

export async function approveTransaction(userOpHash: string, walletAddress: string) {
  const res = await fetch(`${API_BASE}/transaction/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userOpHash, walletAddress }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to approve execution');
  }
  return res.json();
}

export async function killTransaction(userOpHash: string, walletAddress: string) {
  const res = await fetch(`${API_BASE}/transaction/kill`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userOpHash, walletAddress }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to kill transaction');
  }
  return res.json();
}

export async function linkTelegramChat(walletAddress: string, telegramChatId: string) {
  const res = await fetch(`${API_BASE}/telegram/link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ walletAddress, telegramChatId }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to link telegram');
  }
  return res.json();
}

export async function fetchHeldTransactions(eoaAddress: string): Promise<HeldTransaction[]> {
  const res = await fetch(`${API_BASE}/transactions/held?address=${eoaAddress}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch held transactions');
  return res.json();
}

export async function approveHeldTransaction(txHash: string, walletAddress: string) {
  const res = await fetch(`${API_BASE}/transaction/held/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ txHash, walletAddress }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to approve held transaction');
  }
  return res.json() as Promise<{ ok: true; broadcastTxHash: string; confirmed?: boolean }>;
}

export async function denyHeldTransaction(txHash: string, walletAddress: string) {
  const res = await fetch(`${API_BASE}/transaction/held/deny`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ txHash, walletAddress }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Failed to deny held transaction');
  }
  return res.json();
}

export async function fetchTelegramBotInfo(): Promise<{ enabled: boolean; username: string | null }> {
  const res = await fetch(`${API_BASE}/telegram/bot-info`, { cache: 'no-store' });
  if (!res.ok) return { enabled: false, username: null };
  return res.json();
}

export async function fetchWalletProfile(address: string): Promise<WalletProfile | null> {
  const res = await fetch(`${API_BASE}/wallet/profile?address=${address}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchWalletActivity(address: string) {
  const res = await fetch(`${API_BASE}/wallet/activity?address=${address}`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}

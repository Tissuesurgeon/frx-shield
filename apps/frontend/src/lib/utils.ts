import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
export const SHIELD_RPC_URL = process.env.NEXT_PUBLIC_SHIELD_RPC_URL ?? `${API_BASE}/rpc`;

export function shortenAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function threatClass(level: string) {
  if (level === 'HIGH') return 'risk-high';
  if (level === 'MEDIUM') return 'risk-medium';
  return 'risk-low';
}

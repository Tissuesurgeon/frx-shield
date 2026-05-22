import { eq } from 'drizzle-orm';
import type { Database } from '../db/index.js';
import { walletProfiles } from '../db/schema.js';

let registeredEoas = new Set<string>();
let registeredSmartAccounts = new Set<string>();
let lastRefresh = 0;
const REFRESH_MS = 30_000;

async function refreshFromDb(db: Database): Promise<void> {
  const now = Date.now();
  if (now - lastRefresh < REFRESH_MS && registeredEoas.size > 0) {
    return;
  }

  const rows = await db.select().from(walletProfiles);

  registeredEoas = new Set(
    rows
      .filter((r) => r.protectionEnabled)
      .map((r) => (r.ownerEoaAddress ?? r.address).toLowerCase()),
  );

  registeredSmartAccounts = new Set(
    rows
      .map((r) => r.smartAccountAddress?.toLowerCase())
      .filter((a): a is string => Boolean(a)),
  );

  lastRefresh = now;
}

export function registerEoa(address: string): void {
  registeredEoas.add(address.toLowerCase());
  lastRefresh = Date.now();
}

export function registerSmartAccount(address: string): void {
  registeredSmartAccounts.add(address.toLowerCase());
  lastRefresh = Date.now();
}

export async function isRegisteredEoa(db: Database, eoaAddress: string): Promise<boolean> {
  await refreshFromDb(db);
  return registeredEoas.has(eoaAddress.toLowerCase());
}

export async function isRegisteredSmartAccount(
  db: Database,
  smartAccountAddress: string,
): Promise<boolean> {
  await refreshFromDb(db);
  return registeredSmartAccounts.has(smartAccountAddress.toLowerCase());
}

export async function isEoaProtectionEnabled(db: Database, eoaAddress: string): Promise<boolean> {
  const normalized = eoaAddress.toLowerCase();
  const [profile] = await db
    .select()
    .from(walletProfiles)
    .where(eq(walletProfiles.address, normalized))
    .limit(1);

  return Boolean(profile?.protectionEnabled);
}

export async function resolveEoaForSmartAccount(
  db: Database,
  smartAccountAddress: string,
): Promise<string | null> {
  const rows = await db.select().from(walletProfiles);
  const match = rows.find(
    (r) => r.smartAccountAddress?.toLowerCase() === smartAccountAddress.toLowerCase(),
  );
  return match?.ownerEoaAddress ?? match?.address ?? null;
}

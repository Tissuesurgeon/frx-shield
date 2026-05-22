/** Supported networks for FRX Shield demos. */
export const CHAIN_IDS = {
  ANVIL: 31337,
  SEPOLIA: 11155111,
} as const;

export const CHAIN_NAMES: Record<number, string> = {
  [CHAIN_IDS.ANVIL]: 'Anvil',
  [CHAIN_IDS.SEPOLIA]: 'Sepolia',
};

export const DEFAULT_TESTNET_CHAIN_ID = CHAIN_IDS.SEPOLIA;

/** Public Sepolia RPC (override with SEPOLIA_RPC_URL / RPC_HTTP_URL). */
export const SEPOLIA_RPC_HTTP = 'https://ethereum-sepolia-rpc.publicnode.com';

export function getChainName(chainId: number): string {
  return CHAIN_NAMES[chainId] ?? `Chain ${chainId}`;
}

export function isLocalChain(chainId: number): boolean {
  return chainId === CHAIN_IDS.ANVIL;
}

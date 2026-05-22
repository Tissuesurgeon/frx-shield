export interface SepoliaToken {
  symbol: string;
  address: string;
  decimals: number;
}

/** Known Sepolia stablecoins for approve detection and UI labels. */
export const DEFAULT_SEPOLIA_TOKENS: SepoliaToken[] = [
  {
    symbol: 'USDC',
    address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
    decimals: 6,
  },
  {
    symbol: 'USDT',
    address: '0xaA8E23Fb1079EA71e0a56f48a2aa51851D8433D0',
    decimals: 6,
  },
];

export function resolveSepoliaToken(
  contractAddress: string,
  tokens: SepoliaToken[] = DEFAULT_SEPOLIA_TOKENS,
): SepoliaToken | undefined {
  const normalized = contractAddress.toLowerCase();
  return tokens.find((token) => token.address.toLowerCase() === normalized);
}

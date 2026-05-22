import { Implementation, toMetaMaskSmartAccount } from '@metamask/smart-accounts-kit';
import { encodeFunctionData, parseAbi, type Address, type Hex } from 'viem';
import { getUserOperationHash } from 'viem/account-abstraction';
import { sepolia } from 'viem/chains';
import { SEPOLIA_USDC, SEPOLIA_USDT, submitUserOperation } from '@/lib/api';
import {
  createInjectedWalletClientWithAccount,
  createSepoliaBundlerClient,
  ENTRY_POINT_V07,
  sepoliaClient,
} from './client';

const erc20Abi = parseAbi(['function approve(address spender, uint256 amount) returns (bool)']);

const INFINITE_APPROVAL = BigInt(
  '115792089237316195423570985008687907853269984665640564039457584007913129639935',
);

export type ShieldStablecoin = 'USDC' | 'USDT';

const TOKEN_TARGETS: Record<ShieldStablecoin, Address> = {
  USDC: SEPOLIA_USDC,
  USDT: SEPOLIA_USDT,
};

function serializeUserOp(userOp: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(userOp)) {
    if (typeof value === 'bigint') {
      out[key] = `0x${value.toString(16)}`;
    } else {
      out[key] = value;
    }
  }
  return out;
}

async function resolveWalletClient(ownerEoa: Address) {
  const walletClient = await createInjectedWalletClientWithAccount(ownerEoa);
  if (!walletClient) {
    throw new Error('Connect MetaMask on Sepolia, then try again.');
  }
  return walletClient;
}

/**
 * Build, sign, and submit a stablecoin approve UserOp through the FRX gateway (not Pimlico).
 */
export async function submitShieldedTokenApprove(params: {
  token: ShieldStablecoin;
  ownerEoa: Address;
  smartAccountAddress: Address;
  spender?: Address;
}): Promise<Hex> {
  const walletClient = await resolveWalletClient(params.ownerEoa);
  const bundlerClient = createSepoliaBundlerClient();
  if (!bundlerClient) {
    throw new Error('Set NEXT_PUBLIC_BUNDLER_RPC_URL in apps/frontend/.env.local');
  }

  const tokenAddress = TOKEN_TARGETS[params.token];

  const smartAccount = await toMetaMaskSmartAccount({
    client: sepoliaClient,
    implementation: Implementation.Hybrid,
    address: params.smartAccountAddress,
    signer: { walletClient: walletClient as never },
  });

  const spender = params.spender ?? ('0x0000000000000000000000000000000000000001' as Address);
  const callData = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'approve',
    args: [spender, INFINITE_APPROVAL],
  });

  const userOp = await bundlerClient.prepareUserOperation({
    account: smartAccount,
    calls: [{ to: tokenAddress, data: callData, value: BigInt(0) }],
  });

  const signature = await smartAccount.signUserOperation(userOp);
  const signedUserOp = { ...userOp, signature };

  const userOpHash = getUserOperationHash({
    userOperation: signedUserOp,
    entryPointAddress: ENTRY_POINT_V07,
    entryPointVersion: '0.7',
    chainId: sepolia.id,
  });

  await submitUserOperation({
    userOpHash,
    smartAccountAddress: params.smartAccountAddress,
    ownerEoaAddress: params.ownerEoa,
    targetContract: tokenAddress,
    callData,
    userOp: serializeUserOp(signedUserOp as unknown as Record<string, unknown>),
    tokenName: params.token,
  });

  return userOpHash;
}

/** @deprecated use submitShieldedTokenApprove */
export async function submitShieldedUsdcApprove(params: {
  ownerEoa: Address;
  smartAccountAddress: Address;
  spender?: Address;
}): Promise<Hex> {
  return submitShieldedTokenApprove({ ...params, token: 'USDC' });
}

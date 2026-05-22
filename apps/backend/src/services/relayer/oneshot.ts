import {
  createWalletClient,
  createPublicClient,
  http,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import type { Env } from '../../config/env.js';
import { getViemChain } from '../../chain/config.js';
import { shieldModuleAbi } from '../../chain/abis.js';

export class RelayerService {
  private account: ReturnType<typeof privateKeyToAccount> | null = null;
  private publicClient;
  private walletClient;
  private shieldAddress: Hex;

  constructor(private env: Env, shieldAddress: Hex) {
    this.shieldAddress = shieldAddress;
    const chain = getViemChain(env.CHAIN_ID);
    this.publicClient = createPublicClient({ chain, transport: http(env.RPC_HTTP_URL) });
    if (env.RELAYER_PRIVATE_KEY) {
      this.account = privateKeyToAccount(env.RELAYER_PRIVATE_KEY as Hex);
      this.walletClient = createWalletClient({
        account: this.account,
        chain,
        transport: http(env.RPC_HTTP_URL),
      });
    }
  }

  async finalizeRisk(pendingId: Hex, riskScore: number): Promise<Hex> {
    return this.sponsorOrDirect('finalizeRisk', [pendingId, riskScore]);
  }

  async invalidate(pendingId: Hex): Promise<Hex> {
    return this.sponsorOrDirect('invalidate', [pendingId]);
  }

  async forceExecute(pendingId: Hex): Promise<Hex> {
    return this.sponsorOrDirect('forceExecute', [pendingId]);
  }

  async releaseExecution(pendingId: Hex): Promise<Hex> {
    return this.sponsorOrDirect('releaseExecution', [pendingId]);
  }

  private async sponsorOrDirect(fn: string, args: unknown[]): Promise<Hex> {
    try {
      return await this.submitViaOneShot(fn, args);
    } catch (err) {
      console.warn('[1shot] Relay failed, falling back to direct relayer', err);
    }
    return this.writeContract(fn, args);
  }

  private async submitViaOneShot(fn: string, args: unknown[]): Promise<Hex> {
    const response = await fetch(`${this.env.ONESHOT_API_URL}/relay`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.env.ONESHOT_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chainId: this.env.CHAIN_ID,
        contractAddress: this.shieldAddress,
        functionName: fn,
        args,
      }),
    });

    if (!response.ok) throw new Error(`1Shot API error: ${response.status}`);
    const data = (await response.json()) as { txHash?: Hex };
    if (!data.txHash) throw new Error('Missing txHash from 1Shot');
    return data.txHash;
  }

  private async writeContract(fn: string, args: unknown[]): Promise<Hex> {
    if (!this.walletClient) throw new Error('RELAYER_PRIVATE_KEY not configured');
    const chain = getViemChain(this.env.CHAIN_ID);
    const hash = await this.walletClient.writeContract({
      address: this.shieldAddress,
      abi: shieldModuleAbi,
      functionName: fn as 'finalizeRisk' | 'invalidate' | 'forceExecute' | 'releaseExecution',
      args: args as never,
      chain,
    });
    await this.publicClient.waitForTransactionReceipt({ hash });
    return hash;
  }
}

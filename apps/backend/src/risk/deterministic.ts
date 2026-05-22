import {
  APPROVE_SELECTOR,
  INFINITE_APPROVAL,
  RISK_WEIGHTS,
  scoreToThreatLevel,
  type DeterministicFinding,
} from '@frx-shield/shared';
import { decodeFunctionData, type PublicClient, type Hex } from 'viem';
import { erc20Abi } from '../chain/abis.js';
import type { Env } from '../config/env.js';
import { resolveTokenForContract } from '../config/tokens.js';

export interface DeterministicInput {
  targetContract: string;
  callData: Hex;
  walletAddress: string;
  chainId: number;
}

export interface DeterministicResult {
  score: number;
  findings: DeterministicFinding[];
  tokenName?: string;
  approvalAmount?: string;
  spender?: string;
  contractVerified: boolean;
}

const SUSPICIOUS_SELECTORS = new Set([
  '0xa9059cbb', // transfer
  '0x23b872dd', // transferFrom
  '0x42842e0e', // safeTransferFrom
]);

export async function runDeterministicChecks(
  client: PublicClient,
  input: DeterministicInput,
  env?: Env,
): Promise<DeterministicResult> {
  const findings: DeterministicFinding[] = [];
  let score = 0;
  let tokenName: string | undefined;
  let approvalAmount: string | undefined;
  let spender: string | undefined;

  const selector = input.callData.slice(0, 10).toLowerCase();

  if (selector === APPROVE_SELECTOR) {
    try {
      const decoded = decodeFunctionData({ abi: erc20Abi, data: input.callData });
      const amount = decoded.args[1] as bigint;
      spender = decoded.args[0] as string;
      approvalAmount = amount.toString();
      const token = env ? resolveTokenForContract(env, input.targetContract) : undefined;
      tokenName = token?.symbol ?? 'ERC20';

      const decimals = token?.decimals ?? 6;
      const largeThreshold = 1_000_000n * 10n ** BigInt(decimals);

      if (amount === INFINITE_APPROVAL) {
        score += RISK_WEIGHTS.INFINITE_APPROVAL;
        findings.push({
          code: 'INFINITE_APPROVAL',
          message: `Infinite ${tokenName} approval detected`,
          weight: RISK_WEIGHTS.INFINITE_APPROVAL,
        });
      } else if (amount > largeThreshold) {
        score += 2;
        findings.push({
          code: 'LARGE_APPROVAL',
          message: `Unusually large ${tokenName} approval amount`,
          weight: 2,
        });
      }
    } catch {
      findings.push({ code: 'DECODE_FAIL', message: 'Failed to decode approve calldata', weight: 1 });
      score += 1;
    }
  }

  if (SUSPICIOUS_SELECTORS.has(selector)) {
    score += RISK_WEIGHTS.SUSPICIOUS_SELECTOR;
    findings.push({
      code: 'SUSPICIOUS_SELECTOR',
      message: `Suspicious function selector ${selector}`,
      weight: RISK_WEIGHTS.SUSPICIOUS_SELECTOR,
    });
  }

  const bytecode = await client.getBytecode({ address: input.targetContract as Hex });
  const contractVerified = await checkContractVerification(input.targetContract);

  if (!contractVerified) {
    score += RISK_WEIGHTS.UNVERIFIED_CONTRACT;
    findings.push({
      code: 'UNVERIFIED',
      message: 'Contract source code unverified',
      weight: RISK_WEIGHTS.UNVERIFIED_CONTRACT,
    });
  }

  if (bytecode && isProxyBytecode(bytecode)) {
    score += RISK_WEIGHTS.PROXY_CONTRACT;
    findings.push({
      code: 'PROXY',
      message: 'Proxy contract detected',
      weight: RISK_WEIGHTS.PROXY_CONTRACT,
    });
  }

  const blockNumber = await client.getBlockNumber();
  const txCount = await client.getTransactionCount({ address: input.targetContract as Hex });
  if (txCount <= 1 && blockNumber > 100n) {
    score += RISK_WEIGHTS.NEW_CONTRACT;
    findings.push({
      code: 'NEW_CONTRACT',
      message: 'Newly deployed or inactive contract',
      weight: RISK_WEIGHTS.NEW_CONTRACT,
    });
  }

  return {
    score,
    findings,
    tokenName,
    approvalAmount,
    spender,
    contractVerified,
  };
}

function isProxyBytecode(bytecode: Hex): boolean {
  return (
    bytecode.includes('363d3d373d3d3d363d73') ||
    bytecode.includes('5f5f365f5f37') ||
    bytecode.length < 200
  );
}

async function checkContractVerification(address: string): Promise<boolean> {
  if (process.env.MOCK_EXTERNALS === 'true') {
    return address.toLowerCase().endsWith('0000');
  }
  return false;
}

export function mergeScores(deterministic: number, behaviorBonus: number): number {
  return deterministic + behaviorBonus;
}

export { scoreToThreatLevel };

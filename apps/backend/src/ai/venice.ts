import { VeniceRiskResponseSchema, type VeniceRiskResponse } from '@frx-shield/shared';
import type { DeterministicFinding } from '@frx-shield/shared';
import type { Env } from '../config/env.js';

export interface VeniceInput {
  callData: string;
  targetContract: string;
  tokenName?: string;
  approvalAmount?: string;
  findings: DeterministicFinding[];
  behaviorMessage?: string;
  deterministicScore: number;
}

export async function analyzeWithVenice(env: Env, input: VeniceInput): Promise<VeniceRiskResponse> {
  const prompt = buildPrompt(input);

  let response: Response;
  try {
    response = await fetch(env.VENICE_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.VENICE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'venice-uncensored',
        messages: [
          {
            role: 'system',
            content:
              'You are FRX Shield security AI. Respond ONLY with valid JSON matching the schema. No markdown.',
          },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[venice] Request failed — using deterministic fallback:', message);
    return mockVeniceResponse(input);
  }

  if (!response.ok) {
    console.warn('[venice] API error — using deterministic fallback', response.status);
    return mockVeniceResponse(input);
  }

  try {
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return mockVeniceResponse(input);

    const parsed = VeniceRiskResponseSchema.safeParse(JSON.parse(content));
    if (parsed.success) return parsed.data;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[venice] Response parse failed — using deterministic fallback:', message);
  }

  return mockVeniceResponse(input);
}

function buildPrompt(input: VeniceInput): string {
  return JSON.stringify({
    task: 'Analyze this pending smart account transaction',
    targetContract: input.targetContract,
    callData: input.callData,
    tokenName: input.tokenName,
    approvalAmount: input.approvalAmount,
    deterministicScore: input.deterministicScore,
    findings: input.findings,
    behaviorMessage: input.behaviorMessage,
    requiredSchema: {
      riskScore: 'number 0-10',
      threatLevel: 'LOW | MEDIUM | HIGH',
      humanExplanation: 'string',
      assetImpact: 'string',
      recommendedAction: 'CANCEL | REVIEW | EXECUTE',
    },
  });
}

function mockVeniceResponse(input: VeniceInput): VeniceRiskResponse {
  const hasInfinite = input.findings.some((f) => f.code === 'INFINITE_APPROVAL');
  const score = Math.min(10, Math.max(input.deterministicScore, hasInfinite ? 9 : input.deterministicScore));
  const threatLevel = score >= 7 ? 'HIGH' : score >= 4 ? 'MEDIUM' : 'LOW';

  return {
    riskScore: score,
    threatLevel,
    humanExplanation: hasInfinite
      ? 'This transaction grants unlimited token spending authority to an external contract.'
      : 'This transaction requires careful review before execution.',
    assetImpact: hasInfinite
      ? `This approval could allow the contract to transfer ALL ${input.tokenName ?? 'tokens'} from your wallet.`
      : 'Limited asset exposure based on approval amount.',
    recommendedAction: score >= 7 ? 'CANCEL' : score >= 4 ? 'REVIEW' : 'EXECUTE',
  };
}

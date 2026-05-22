import type { VeniceRiskResponse, DeterministicFinding } from '@frx-shield/shared';
import type { Env } from '../config/env.js';

export interface ShieldAlertPayload {
  userOpHash: string;
  pendingId: string;
  walletAddress: string;
  etaSeconds: number;
  riskScore: number;
  threatLevel: string;
  findings: DeterministicFinding[];
  ai: VeniceRiskResponse;
  behaviorMessage?: string;
  targetContract?: string;
}

export interface WalletConnectedPayload {
  ownerEoa: string;
  smartAccountAddress: string;
  isNew: boolean;
}

export interface TelegramLinkedPayload {
  walletAddress: string;
  smartAccountAddress?: string | null;
}

export interface HeldAlertPayload {
  txHash: string;
  walletAddress: string;
  riskScore: number;
  threatLevel: string;
  findings: Array<{ code: string; message: string; weight: number }>;
  ai: {
    humanExplanation: string;
    assetImpact: string;
    recommendedAction?: string;
    riskScore?: number;
  };
  behaviorMessage?: string;
  targetContract?: string;
}

export interface HeldPendingAlertPayload {
  txHash: string;
  walletAddress: string;
  targetContract?: string;
}

interface BotInfo {
  enabled: boolean;
  username: string | null;
}

/** HTTP client for the Python Telegram sidecar (`apps/telegram-bot`). */
export class TelegramBotService {
  private serviceUrl: string;
  private cachedBotInfo: BotInfo = { enabled: false, username: null };
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  constructor(env: Env) {
    this.serviceUrl = env.TELEGRAM_SERVICE_URL.replace(/\/$/, '');
  }

  /** @deprecated Actions are handled by the Python bot service. */
  setActionHandler(_handler: (userOpHash: string, action: 'approve' | 'kill') => Promise<void>) {
    // no-op — Python bot calls backend /transaction/approve|kill directly
  }

  isEnabled(): boolean {
    return this.cachedBotInfo.enabled;
  }

  getBotUsername(): string | null {
    return this.cachedBotInfo.username;
  }

  start() {
    void this.refreshBotInfo();
    this.refreshTimer = setInterval(() => {
      void this.refreshBotInfo();
    }, 15_000);
  }

  stop() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  async sendShieldAlert(chatId: string, payload: ShieldAlertPayload) {
    await this.postNotify('/notify/shield-alert', { chatId, ...payload });
  }

  async sendWalletConnectedNotification(chatId: string, payload: WalletConnectedPayload) {
    await this.postNotify('/notify/wallet-connected', { chatId, ...payload });
  }

  async sendTelegramLinkedNotification(chatId: string, payload: TelegramLinkedPayload) {
    await this.postNotify('/notify/telegram-linked', { chatId, ...payload });
  }

  async sendHeldAlert(chatId: string, payload: HeldAlertPayload) {
    await this.postNotify('/notify/held-alert', { chatId, ...payload });
  }

  async sendHeldPendingAlert(chatId: string, payload: HeldPendingAlertPayload) {
    await this.postNotify('/notify/held-pending', { chatId, ...payload });
  }

  private async refreshBotInfo() {
    try {
      const res = await fetch(`${this.serviceUrl}/bot-info`, {
        signal: AbortSignal.timeout(5_000),
      });
      if (!res.ok) return;
      this.cachedBotInfo = (await res.json()) as BotInfo;
    } catch {
      this.cachedBotInfo = { enabled: false, username: this.cachedBotInfo.username };
    }
  }

  private async postNotify(path: string, body: Record<string, unknown>) {
    try {
      const res = await fetch(`${this.serviceUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        console.warn(`[telegram] Notify failed (${res.status}): ${detail || path}`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[telegram] Notify skipped — Python service unreachable: ${message}`);
    }
  }
}

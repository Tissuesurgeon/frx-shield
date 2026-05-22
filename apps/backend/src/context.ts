import type { Database } from './db/index.js';
import type { Env } from './config/env.js';
import type { TelegramBotService } from './bot/telegram.js';
import type { Queue } from 'bullmq';
import type { PublicClient } from 'viem';
import type { RelayerService } from './services/relayer/oneshot.js';
import type { UserOpGatewayService } from './services/userop-gateway.js';
import type { HeldTxGatewayService } from './services/held-tx-gateway.js';

export interface AppContext {
  db: Database;
  env: Env;
  telegram: TelegramBotService;
  riskQueue: Queue;
  heldRiskQueue: Queue;
  client: PublicClient;
  relayer: RelayerService;
  userOpGateway: UserOpGatewayService;
  heldTxGateway: HeldTxGatewayService;
}

import './config/dotenv.js';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketServer } from 'socket.io';
import { Redis } from 'ioredis';
import { createPublicClient, http, type Hex } from 'viem';
import { eq } from 'drizzle-orm';
import { loadEnv, getCorsOrigins } from './config/env.js';
import { getViemChain } from './chain/config.js';
import { createDb } from './db/index.js';
import { registerRoutes } from './routes/index.js';
import { setSocketServer } from './ws/socket.js';
import { TelegramBotService } from './bot/telegram.js';
import { createQueues, startRiskWorker, startReleaseWorker } from './workers/risk.worker.js';
import { startHeldRiskWorker } from './workers/held-risk.worker.js';
import { RelayerService } from './services/relayer/oneshot.js';
import { UserOpGatewayService } from './services/userop-gateway.js';
import { HeldTxGatewayService } from './services/held-tx-gateway.js';
import { registerRpcProxy } from './rpc/proxy.js';
import { startChainListener } from './chain/listener.js';
import { pendingTransactions } from './db/schema.js';
import { TX_STATUS } from '@frx-shield/shared';
import type { AppContext } from './context.js';

const DEFAULT_SHIELD = '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0' as Hex;

async function main() {
  const env = loadEnv();
  const db = createDb(env.DATABASE_URL);
  const shieldAddress = (env.SHIELD_MODULE_ADDRESS ?? DEFAULT_SHIELD) as Hex;

  const corsOrigins = getCorsOrigins(env);

  const fastify = Fastify({ logger: true });
  await fastify.register(cors, { origin: corsOrigins });

  const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
  const { riskQueue, heldRiskQueue } = createQueues(redis);
  const telegram = new TelegramBotService(env);
  const relayer = new RelayerService(env, shieldAddress);
  const userOpGateway = new UserOpGatewayService(db, env, relayer, riskQueue);
  const heldTxGateway = new HeldTxGatewayService(db, env, heldRiskQueue);

  const chain = getViemChain(env.CHAIN_ID);
  const client = createPublicClient({ chain, transport: http(env.RPC_HTTP_URL) });

  const ctx: AppContext = {
    db,
    env,
    telegram,
    riskQueue,
    heldRiskQueue,
    client,
    relayer,
    userOpGateway,
    heldTxGateway,
  };

  telegram.start();
  startRiskWorker(redis, { db, env, client, relayer, telegram, userOpGateway });
  startHeldRiskWorker(redis, { db, env, client, telegram });
  startReleaseWorker(redis);

  setInterval(async () => {
    try {
      const rows = await db.select().from(pendingTransactions);
      for (const row of rows) {
        if (!row.executableAt || row.status === TX_STATUS.INVALIDATED) continue;
        const eta = Math.max(0, Math.floor((row.executableAt.getTime() - Date.now()) / 1000));
        if ([TX_STATUS.DELAYED, TX_STATUS.ANALYZING, TX_STATUS.QUEUED].includes(row.status as typeof TX_STATUS.DELAYED)) {
          const { emitTimerTick } = await import('./ws/socket.js');
          emitTimerTick(row.pendingId, eta);
        }
      }
    } catch (err) {
      fastify.log.warn({ err }, 'Timer tick skipped — database unavailable');
    }
  }, 1000);

  await registerRoutes(fastify, ctx);
  await registerRpcProxy(fastify, ctx);

  await fastify.ready();
  const io = new SocketServer(fastify.server, {
    cors: { origin: corsOrigins, credentials: true },
  });
  setSocketServer(io);

  io.on('connection', (socket) => {
    socket.emit('connected', { ok: true });
  });

  if (env.SHIELD_MODULE_ADDRESS) {
    try {
      startChainListener(env, db, riskQueue, shieldAddress);
    } catch (err) {
      fastify.log.warn({ err }, 'Chain listener unavailable');
    }
  } else {
    fastify.log.warn('SHIELD_MODULE_ADDRESS not set — chain listener disabled');
  }

  await fastify.listen({ port: env.PORT, host: '0.0.0.0' });
  fastify.log.info(`FRX Shield backend listening on :${env.PORT} (EOA RPC proxy + Smart Account MVP)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

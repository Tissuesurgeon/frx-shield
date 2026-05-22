import type { FastifyInstance } from 'fastify';
import { eq, desc } from 'drizzle-orm';
import {
  WalletConnectSchema,
  WalletDelegateSchema,
  TelegramLinkSchema,
  SubmitUserOpSchema,
  UserOpActionSchema,
  TransactionActionSchema,
  HeldTransactionActionSchema,
} from '@frx-shield/shared';
import { TX_STATUS, HELD_TX_STATUS } from '@frx-shield/shared';
import type { Hex } from 'viem';
import type { AppContext } from '../context.js';
import {
  users,
  walletProfiles,
  telegramLinks,
  pendingTransactions,
  riskAssessments,
  securityEvents,
  heldTransactions,
} from '../db/schema.js';
import { registerEoa, registerSmartAccount } from '../services/registered-wallets.js';
import { emitQueueUpdate } from '../ws/socket.js';

async function buildProfileResponse(ctx: AppContext, profile: typeof walletProfiles.$inferSelect) {
  const ownerEoa = (profile.ownerEoaAddress ?? profile.address).toLowerCase();
  const [telegram] = await ctx.db
    .select()
    .from(telegramLinks)
    .where(eq(telegramLinks.walletAddress, ownerEoa))
    .limit(1);

  return {
    address: ownerEoa,
    ownerEoaAddress: ownerEoa,
    smartAccountAddress: profile.smartAccountAddress,
    protectionEnabled: profile.protectionEnabled,
    chainId: profile.chainId,
    telegramLinked: Boolean(telegram),
    telegramChatId: telegram?.telegramChatId ?? null,
    delegationGranted: Boolean(profile.delegationGrantedAt),
    delegationGrantedAt: profile.delegationGrantedAt?.toISOString() ?? null,
    linkedAt: profile.createdAt.toISOString(),
  };
}

export async function registerRoutes(app: FastifyInstance, ctx: AppContext) {
  app.post('/wallet/connect', async (req, reply) => {
    const body = WalletConnectSchema.parse(req.body);
    const ownerEoa = body.address.toLowerCase();
    const smartAccount = body.smartAccountAddress?.toLowerCase() ?? null;
    let isNew = false;

    let [existing] = await ctx.db
      .select()
      .from(walletProfiles)
      .where(eq(walletProfiles.address, ownerEoa))
      .limit(1);

    if (!existing) {
      isNew = true;
      const [user] = await ctx.db.insert(users).values({}).returning();
      [existing] = await ctx.db
        .insert(walletProfiles)
        .values({
          userId: user.id,
          address: ownerEoa,
          ownerEoaAddress: ownerEoa,
          smartAccountAddress: smartAccount,
          chainId: body.chainId,
          protectionEnabled: body.protectionEnabled,
        })
        .returning();
    } else {
      [existing] = await ctx.db
        .update(walletProfiles)
        .set({
          ownerEoaAddress: ownerEoa,
          smartAccountAddress: smartAccount,
          chainId: body.chainId,
          protectionEnabled: body.protectionEnabled,
          updatedAt: new Date(),
        })
        .where(eq(walletProfiles.address, ownerEoa))
        .returning();
    }

    registerEoa(ownerEoa);
    if (smartAccount) registerSmartAccount(smartAccount);

    const profileResponse = await buildProfileResponse(ctx, existing);

    const [telegram] = await ctx.db
      .select()
      .from(telegramLinks)
      .where(eq(telegramLinks.walletAddress, ownerEoa))
      .limit(1);

    if (telegram && body.notifyTelegram !== false) {
      void ctx.telegram.sendWalletConnectedNotification(telegram.telegramChatId, {
        ownerEoa,
        smartAccountAddress: smartAccount ?? ownerEoa,
        isNew,
      });
    }

    return reply.send({
      ...profileResponse,
      isNew,
    });
  });

  app.post('/wallet/delegate', async (req, reply) => {
    const body = WalletDelegateSchema.parse(req.body);
    const ownerEoa = body.ownerEoaAddress.toLowerCase();
    const smartAccount = body.smartAccountAddress.toLowerCase();

    const [existing] = await ctx.db
      .select()
      .from(walletProfiles)
      .where(eq(walletProfiles.address, ownerEoa))
      .limit(1);

    if (!existing) {
      return reply.status(404).send({ error: 'Connect wallet first' });
    }

    const [updated] = await ctx.db
      .update(walletProfiles)
      .set({
        smartAccountAddress: smartAccount,
        ownerEoaAddress: ownerEoa,
        delegationGrantedAt: new Date(),
        delegationPolicyJson: body.delegationPolicy ?? {},
        updatedAt: new Date(),
      })
      .where(eq(walletProfiles.address, ownerEoa))
      .returning();

    registerSmartAccount(smartAccount);

    await ctx.db.insert(securityEvents).values({
      walletAddress: smartAccount,
      eventType: 'DELEGATION_GRANTED',
      message: 'ERC-7715 delegation granted to FRX Shield',
      metadata: body.delegationPolicy ?? {},
    });

    return reply.send(await buildProfileResponse(ctx, updated));
  });

  app.get('/wallet/profile', async (req, reply) => {
    const address = (req.query as { address?: string }).address;
    if (!address) return reply.status(400).send({ error: 'address required' });

    const normalized = address.toLowerCase();
    let [profile] = await ctx.db
      .select()
      .from(walletProfiles)
      .where(eq(walletProfiles.address, normalized))
      .limit(1);

    if (!profile) {
      [profile] = await ctx.db
        .select()
        .from(walletProfiles)
        .where(eq(walletProfiles.smartAccountAddress, normalized))
        .limit(1);
    }

    if (!profile) return reply.status(404).send({ error: 'Wallet not found' });

    if (profile.smartAccountAddress) registerSmartAccount(profile.smartAccountAddress);

    return reply.send(await buildProfileResponse(ctx, profile));
  });

  app.post('/telegram/link', async (req, reply) => {
    const body = TelegramLinkSchema.parse(req.body);
    const walletAddress = body.walletAddress.toLowerCase();
    const telegramUserId = body.telegramUserId ?? body.telegramChatId;

    await ctx.db
      .insert(telegramLinks)
      .values({
        walletAddress,
        telegramUserId,
        telegramChatId: body.telegramChatId,
      })
      .onConflictDoUpdate({
        target: telegramLinks.walletAddress,
        set: {
          telegramUserId,
          telegramChatId: body.telegramChatId,
        },
      });

    const [profile] = await ctx.db
      .select()
      .from(walletProfiles)
      .where(eq(walletProfiles.address, walletAddress))
      .limit(1);

    void ctx.telegram.sendTelegramLinkedNotification(body.telegramChatId, {
      walletAddress,
      smartAccountAddress: profile?.smartAccountAddress ?? null,
    });

    return reply.send({ ok: true, telegramChatId: body.telegramChatId });
  });

  app.get('/telegram/bot-info', async (_req, reply) => {
    try {
      const res = await fetch(`${ctx.env.TELEGRAM_SERVICE_URL.replace(/\/$/, '')}/bot-info`, {
        signal: AbortSignal.timeout(5_000),
      });
      if (res.ok) return reply.send(await res.json());
    } catch {
      // fall through to cached client state
    }
    return reply.send({
      enabled: ctx.telegram.isEnabled(),
      username: ctx.telegram.getBotUsername(),
    });
  });

  app.post('/transaction/submit', async (req, reply) => {
    const body = SubmitUserOpSchema.parse(req.body);

    const [profile] = await ctx.db
      .select()
      .from(walletProfiles)
      .where(eq(walletProfiles.smartAccountAddress, body.smartAccountAddress.toLowerCase()))
      .limit(1);

    if (!profile?.protectionEnabled) {
      return reply.status(403).send({ error: 'Smart account not registered or protection disabled' });
    }

    if (!profile.delegationGrantedAt) {
      return reply.status(403).send({ error: 'ERC-7715 delegation not granted' });
    }

    try {
      const result = await ctx.userOpGateway.submitUserOp({
        userOpHash: body.userOpHash as Hex,
        smartAccountAddress: body.smartAccountAddress as Hex,
        ownerEoaAddress: body.ownerEoaAddress as Hex,
        targetContract: body.targetContract as Hex,
        callData: body.callData as Hex,
        userOp: body.userOp,
        tokenName: body.tokenName,
      });
      return reply.send({ ok: true, ...result });
    } catch (err) {
      return reply.status(500).send({ error: err instanceof Error ? err.message : 'Submit failed' });
    }
  });

  app.get('/transactions/pending', async (req, reply) => {
    const address = (req.query as { address?: string }).address;
    if (!address) return reply.status(400).send({ error: 'address required (smart account)' });

    const rows = await ctx.db
      .select()
      .from(pendingTransactions)
      .where(eq(pendingTransactions.walletAddress, address.toLowerCase()))
      .orderBy(desc(pendingTransactions.createdAt));

    const enriched = await Promise.all(
      rows
        .filter((r) => ![TX_STATUS.EXECUTED, TX_STATUS.INVALIDATED, TX_STATUS.FORCE_EXECUTED].includes(r.status as typeof TX_STATUS.EXECUTED))
        .map(async (row) => {
          const [assessment] = await ctx.db
            .select()
            .from(riskAssessments)
            .where(eq(riskAssessments.pendingTransactionId, row.id))
            .limit(1);

          const etaSeconds = row.executableAt
            ? Math.max(0, Math.floor((row.executableAt.getTime() - Date.now()) / 1000))
            : 0;

          return {
            id: row.id,
            pendingId: row.pendingId,
            userOpHash: row.userOpHash,
            walletAddress: row.walletAddress,
            targetContract: row.targetContract,
            callData: row.callData,
            tokenName: row.tokenName,
            approvalAmount: row.approvalAmount,
            contractVerified: row.contractVerified,
            riskScore: row.riskScore,
            threatLevel: row.threatLevel,
            status: row.status,
            executableAt: row.executableAt?.toISOString(),
            etaSeconds,
            createdAt: row.createdAt.toISOString(),
            findings: assessment?.findings ?? [],
            aiExplanation: assessment?.aiExplanation,
            assetImpact: assessment?.assetImpact,
            recommendedAction: assessment?.recommendedAction,
          };
        }),
    );

    return reply.send(enriched);
  });

  app.get('/wallet/activity', async (req, reply) => {
    const address = (req.query as { address?: string }).address;
    if (!address) return reply.status(400).send({ error: 'address required' });

    const normalized = address.toLowerCase();
    const events = await ctx.db
      .select()
      .from(securityEvents)
      .where(eq(securityEvents.walletAddress, normalized))
      .orderBy(desc(securityEvents.createdAt))
      .limit(50);

    return reply.send(events);
  });

  app.get('/risk/:userOpHash', async (req, reply) => {
    const { userOpHash } = req.params as { userOpHash: string };
    const [tx] = await ctx.db
      .select()
      .from(pendingTransactions)
      .where(eq(pendingTransactions.userOpHash, userOpHash.toLowerCase()))
      .limit(1);

    if (!tx) return reply.status(404).send({ error: 'Not found' });

    const [assessment] = await ctx.db
      .select()
      .from(riskAssessments)
      .where(eq(riskAssessments.pendingTransactionId, tx.id))
      .limit(1);

    return reply.send({ transaction: tx, assessment });
  });

  app.post('/transaction/approve', async (req, reply) => {
    const body = UserOpActionSchema.parse(req.body);
    const result = await ctx.userOpGateway.approveExecution(body.userOpHash);
    if (!result.ok) return reply.status(400).send({ error: result.error });
    return reply.send({ ok: true, bundlerHash: result.bundlerHash });
  });

  app.post('/transaction/kill', async (req, reply) => {
    const body = UserOpActionSchema.parse(req.body);
    const result = await ctx.userOpGateway.killTransaction(body.userOpHash);
    if (!result.ok) return reply.status(400).send({ error: result.error });
    return reply.send({ ok: true });
  });

  /** @deprecated use /transaction/approve with userOpHash */
  app.post('/transaction/execute', async (req, reply) => {
    const body = TransactionActionSchema.parse(req.body);
    const [tx] = await ctx.db
      .select()
      .from(pendingTransactions)
      .where(eq(pendingTransactions.pendingId, body.pendingId.toLowerCase()))
      .limit(1);
    if (!tx?.userOpHash) return reply.status(404).send({ error: 'Not found' });
    const result = await ctx.userOpGateway.approveExecution(tx.userOpHash);
    if (!result.ok) return reply.status(400).send({ error: result.error });
    return reply.send({ ok: true });
  });

  app.post('/transaction/held/approve', async (req, reply) => {
    const body = HeldTransactionActionSchema.parse(req.body);
    const result = await ctx.heldTxGateway.approveHeldTx(body.txHash);
    if (!result.ok) return reply.status(400).send({ error: result.error });
    return reply.send({ ok: true, broadcastTxHash: result.broadcastTxHash, confirmed: result.confirmed });
  });

  app.post('/transaction/held/deny', async (req, reply) => {
    const body = HeldTransactionActionSchema.parse(req.body);
    const result = await ctx.heldTxGateway.denyHeldTx(body.txHash);
    if (!result.ok) return reply.status(400).send({ error: result.error });
    return reply.send({ ok: true });
  });

  app.get('/transactions/held', async (req, reply) => {
    const address = (req.query as { address?: string }).address;
    if (!address) return reply.status(400).send({ error: 'address required (EOA)' });

    const rows = await ctx.db
      .select()
      .from(heldTransactions)
      .where(eq(heldTransactions.walletAddress, address.toLowerCase()))
      .orderBy(desc(heldTransactions.createdAt));

    return reply.send(
      rows
        .filter((r) => ![HELD_TX_STATUS.DENIED, HELD_TX_STATUS.FAILED].includes(r.status as typeof HELD_TX_STATUS.DENIED))
        .map((row) => ({
          id: row.id,
          txHash: row.txHash,
          walletAddress: row.walletAddress,
          toAddress: row.toAddress,
          callData: row.callData,
          value: row.value,
          status: row.status,
          riskScore: row.riskScore,
          threatLevel: row.threatLevel,
          broadcastTxHash: row.broadcastTxHash,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
          findings: row.findings ?? [],
          aiExplanation: row.aiExplanation,
          assetImpact: row.assetImpact,
          recommendedAction: row.recommendedAction,
        })),
    );
  });

  app.get('/health', async () => ({
    ok: true,
    mode: 'eoa-rpc-proxy-mvp',
    chainId: ctx.env.CHAIN_ID,
    rpcProxy: '/rpc',
  }));
}

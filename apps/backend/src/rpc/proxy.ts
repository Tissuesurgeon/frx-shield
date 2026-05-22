import type { FastifyInstance } from 'fastify';
import { parseTransaction, recoverTransactionAddress, type Hex } from 'viem';
import type { AppContext } from '../context.js';
import { isEoaProtectionEnabled, isRegisteredEoa, registerEoa } from '../services/registered-wallets.js';
import { formatHeldTxForRpc, lookupHeldTxForRpc } from './held-tx-rpc.js';

const INTERCEPTED_SEND_METHODS = new Set(['eth_sendrawtransaction', 'eth_sendRawTransaction']);
const HELD_LOOKUP_METHODS = new Set([
  'eth_gettransactionbyhash',
  'eth_getTransactionByHash',
  'eth_gettransactionreceipt',
  'eth_getTransactionReceipt',
]);

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: number | string | null;
  method?: string;
  params?: unknown[];
};

function rpcResult(id: JsonRpcRequest['id'], result: unknown) {
  return { jsonrpc: '2.0', id: id ?? null, result };
}

function rpcError(id: JsonRpcRequest['id'], code: number, message: string, data?: unknown) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message, data } };
}

async function forwardUpstream(upstreamUrl: string, body: JsonRpcRequest) {
  const res = await fetch(upstreamUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function registerRpcProxy(app: FastifyInstance, ctx: AppContext) {
  const upstream = ctx.env.RPC_HTTP_URL;

  const handleRpc = async (body: JsonRpcRequest | JsonRpcRequest[]): Promise<unknown> => {
    if (Array.isArray(body)) {
      return Promise.all(body.map((entry) => handleRpc(entry)));
    }

    const { id, method, params } = body;
    if (!method) {
      return rpcError(id, -32600, 'Invalid Request');
    }

    const methodLower = method.toLowerCase();

    if (HELD_LOOKUP_METHODS.has(methodLower)) {
      const txHash = ((params?.[0] ?? '') as string).toLowerCase();
      if (txHash.startsWith('0x')) {
        const held = await lookupHeldTxForRpc(ctx.db, txHash);
        if (held) {
          if (held.hideFromRpc) {
            return rpcResult(id, null);
          }

          if (methodLower.includes('receipt')) {
            if (held.showAsPending) {
              return rpcResult(id, null);
            }
            return forwardUpstream(upstream, body);
          }

          if (held.showAsPending) {
            return rpcResult(
              id,
              formatHeldTxForRpc(held.rawTx, held.txHash, held.walletAddress),
            );
          }

          return forwardUpstream(upstream, body);
        }
      }
    }

    if (INTERCEPTED_SEND_METHODS.has(methodLower)) {
      const rawTx = (params?.[0] ?? '') as string;
      if (!rawTx || !rawTx.startsWith('0x')) {
        return rpcError(id, -32602, 'Invalid raw transaction');
      }

      try {
        const parsed = parseTransaction(rawTx as Hex);
        const from = (
          await recoverTransactionAddress({
            serializedTransaction: rawTx as Parameters<typeof recoverTransactionAddress>[0]['serializedTransaction'],
          })
        ).toLowerCase();

        registerEoa(from);
        const registered = await isRegisteredEoa(ctx.db, from);
        const protected_ = registered && (await isEoaProtectionEnabled(ctx.db, from));

        if (protected_) {
          const result = await ctx.heldTxGateway.holdTransaction({
            rawTx: rawTx as Hex,
            walletAddress: from,
            toAddress: parsed.to ?? undefined,
            callData: parsed.data,
            value: parsed.value,
            nonce: parsed.nonce,
          });
          // Return the hash so MetaMask tracks the tx as pending until FRX approves/denies.
          return rpcResult(id, result.txHash);
        }
      } catch (err) {
        ctx.env.NODE_ENV === 'development' &&
          console.warn('[rpc] hold parse failed, forwarding:', err instanceof Error ? err.message : err);
      }
    }

    return forwardUpstream(upstream, body);
  };

  app.post('/rpc', async (req, reply) => {
    try {
      const result = await handleRpc(req.body as JsonRpcRequest | JsonRpcRequest[]);
      return reply.send(result);
    } catch (err) {
      return reply.send(
        rpcError(null, -32603, err instanceof Error ? err.message : 'Internal error'),
      );
    }
  });

  app.get('/rpc', async (_req, reply) => {
    return reply.send({
      ok: true,
      mode: 'frx-shield-eoa-proxy',
      upstream,
      intercepts: ['eth_sendRawTransaction', 'eth_getTransactionByHash', 'eth_getTransactionReceipt'],
    });
  });
}

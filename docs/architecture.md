# FRX Shield Architecture

## System Overview

```mermaid
flowchart TB
  subgraph client [Client Layer]
    Dashboard[Next.js Dashboard]
    MetaMask[MetaMask Smart Account]
    TelegramUser[Telegram User]
  end

  subgraph backend [Backend Layer]
    API[Fastify REST]
    Gateway[UserOp Gateway]
    WS[Socket.IO]
    RiskWorker[BullMQ Risk Worker]
    Telegram[Telegraf Bot]
    Venice[Venice AI]
    Relayer[1Shot Relayer]
    Listener[viem Event Listener]
    Bundler[Pimlico Bundler]
  end

  subgraph chain [Sepolia]
    Shield[FRXShieldModule]
    Storage[PendingTransactionStorage]
    EntryPoint[ERC-4337 EntryPoint]
  end

  subgraph data [Data Layer]
    PG[(PostgreSQL)]
    Redis[(Redis)]
  end

  MetaMask --> Dashboard
  Dashboard --> Gateway
  Gateway --> Shield
  Gateway --> Redis
  Shield --> Storage
  Listener --> API
  RiskWorker --> Venice
  RiskWorker --> Telegram
  RiskWorker --> Relayer
  Relayer --> Shield
  TelegramUser --> Telegram
  Gateway --> Bundler
  Bundler --> EntryPoint
  API --> PG
  WS --> Dashboard
  API --> WS
```

## Transaction Lifecycle

1. User connects MetaMask Smart Account on Sepolia and grants ERC-7715 delegation to FRX Shield.
2. User initiates a real transaction (e.g. USDC `approve`) — frontend builds a signed UserOperation.
3. Frontend submits UserOp to `POST /transaction/submit` — **not** directly to Pimlico.
4. UserOp Gateway calls `FRXShieldModule.enqueue(smartAccount, target, callData, userOpHash)` via relayer.
5. Pending tx stored on-chain and in `pending_transactions` with serialized UserOp JSON.
6. BullMQ risk worker runs deterministic scoring, behavior analysis, and Venice AI.
7. Relayer calls `finalizeRisk` on-chain; delay window (0s / 20s / 120s) is enforced.
8. Telegram alert + dashboard queue show **Approve Execution** / **Kill Transaction**.
9. **Approve** → gateway calls `releaseExecution` then `eth_sendUserOperation` to Pimlico.
10. **Kill** → relayer calls `invalidate(pendingId)` — UserOp permanently disabled.

## Interception Model

| Path | Status |
|------|--------|
| MetaMask Smart Account + ERC-7715 delegation | **Primary (MVP)** |
| UserOp gateway hold before bundler submission | **Primary (MVP)** |
| RPC proxy EOA hold | Deprecated |
| DemoSmartAccount / custom factory | Reference only |

## Risk Scoring

| Signal | Weight |
|--------|--------|
| Infinite approval | +4 |
| Unverified contract | +3 |
| Deployed < 24h | +2 |
| Proxy contract | +2 |
| Abnormal behavior | +3 |

Bands: 0–3 LOW, 4–6 MEDIUM, 7+ HIGH

## Delay Policy

| Level | Delay |
|-------|-------|
| LOW | 0s |
| MEDIUM | 20s |
| HIGH | 120s |

Invalidation marks queue entry permanently canceled — no nonce replacement.

## Key Environment Variables

| Variable | Purpose |
|----------|---------|
| `CHAIN_ID` | 11155111 (Sepolia) |
| `SHIELD_MODULE_ADDRESS` | Deployed FRXShieldModule |
| `STORAGE_ADDRESS` | PendingTransactionStorage |
| `PIMLICO_API_KEY` / `BUNDLER_RPC_URL` | UserOp submission on approve |
| `RELAYER_PRIVATE_KEY` | On-chain enqueue / finalize (1Shot fallback) |
| `ONESHOT_API_KEY` | Gasless finalize / invalidate / kill (required) |
| `VENICE_API_KEY` | AI risk explanation (required) |
| `TELEGRAM_BOT_TOKEN` | Alert delivery + Approve/Kill (required) |

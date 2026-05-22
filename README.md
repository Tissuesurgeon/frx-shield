# FRX Shield

**AI-Powered Transaction Firewall for MetaMask Smart Accounts**

FRX Shield is a programmable execution firewall that sits between your wallet and the blockchain. Outgoing transactions are intercepted, analyzed, and paused until you explicitly **approve** or **reject** them via the dashboard or Telegram.

> **Hackathon MVP:** The live demo runs on **Ethereum Sepolia testnet** for safe end-to-end testing. The architecture is network-agnostic and targets production deployment on mainnet and L2 ecosystems with ERC-4337 smart accounts.

## What it does

| Capability | Implementation |
|------------|----------------|
| **EOA RPC firewall** (primary demo) | MetaMask Sepolia → `POST /rpc` → hold before broadcast |
| Pending execution queue | `held_transactions` table + WebSocket `held:update` |
| Hybrid risk engine | Deterministic checks + behavior profile + **Venice AI** |
| User actions (EOA) | **Approve** / **Reject** (dashboard + Telegram) |
| User actions (UserOp) | **Approve Execution** / **Kill Transaction** (on-chain module) |
| Real-time dashboard | Security console — live queue, AI explanations, activity timeline |
| Telegram alerts | Python sidecar (`apps/telegram-bot`) with inline action buttons |
| Gasless on-chain ops | **1Shot** relayer for Smart Account module actions |
| Smart Account path | ERC-4337 UserOps + ERC-7715 delegation + `FRXShieldModule` |
| Landing & docs | [`/`](http://localhost:3000) marketing site + [`/docs`](http://localhost:3000/docs) whitepaper v2.0 |

## Architecture

```mermaid
sequenceDiagram
  participant User
  participant MM as MetaMask
  participant RPC as FRX RPC Proxy
  participant GW as HeldTxGateway
  participant Risk as Held Risk Worker + Venice
  participant TG as Telegram
  participant Chain as Sepolia

  User->>MM: Sign transaction
  MM->>RPC: eth_sendRawTransaction
  RPC->>GW: holdTransaction (not broadcast)
  RPC-->>MM: txHash (shows as pending)
  GW->>Risk: BullMQ held-risk job
  Risk->>TG: Alert + Approve / Reject
  alt Approve
    GW->>Chain: sendRawTransaction
  else Reject
    GW->>GW: status = denied (permanently invalidated)
    MM->>MM: wallet_cancelTransaction (dashboard)
  end
```

**Five layers:** Smart Account → FRX RPC → Security Engine → Venice AI → Telegram messaging.

Full technical write-up: **http://localhost:3000/docs** (Whitepaper v2.0).

See also [`docs/architecture.md`](docs/architecture.md) and [`docs/openapi.yaml`](docs/openapi.yaml).

## Monorepo layout

```
apps/
  backend/      Fastify API, EOA RPC proxy (/rpc), UserOp gateway, BullMQ workers
  telegram-bot/ Python Telegram bot + notification API (sidecar on :4001)
  frontend/     Next.js — landing page, /docs, /dashboard security console
  contracts/    FRXShieldModule, PendingTransactionStorage, RiskPolicyManager
  docker/       Postgres + Redis (local dev)
packages/
  shared/       Zod schemas, risk constants, shared types
scripts/
  deploy-sepolia.sh
  faucet-sepolia.sh
```

## Prerequisites

- **Node.js 20+**, **pnpm 9+**, **Python 3.11+**, **Docker**, **Foundry**
- **MetaMask** on Sepolia (Flask 13.5+ recommended for Smart Account / ERC-7715 features)
- **Sepolia ETH** — [Alchemy faucet](https://www.alchemy.com/faucets/ethereum-sepolia) or [sepoliafaucet.com](https://sepoliafaucet.com/)
- **Venice AI API key** — https://venice.ai/
- **Telegram bot token** — [@BotFather](https://t.me/BotFather)
- **1Shot API key** — https://1shotapi.com/ (Smart Account on-chain path)
- **Pimlico API key** — https://dashboard.pimlico.io/ (UserOp bundler, optional for EOA-only demo)

## Quick start

### 1. Install dependencies

```bash
pnpm install
pnpm --filter @frx-shield/shared build
```

### 2. Start infrastructure

```bash
docker compose -f apps/docker/docker-compose.yml up postgres redis -d
```

Postgres listens on **localhost:5433** (mapped from container 5432).

### 3. Configure environment

```bash
cp .env.example .env
cp .env.example apps/frontend/.env.local
```

Key backend variables (`.env`):

| Variable | Required | Purpose |
|----------|----------|---------|
| `CHAIN_ID` | yes | `11155111` (Sepolia demo) |
| `RPC_HTTP_URL` | yes | Upstream Sepolia JSON-RPC (proxy forwards here) |
| `DATABASE_URL` | yes | Postgres connection string |
| `REDIS_URL` | yes | BullMQ job queue |
| `VENICE_API_KEY` | yes | AI risk explanations |
| `TELEGRAM_BOT_TOKEN` | yes | Python `apps/telegram-bot` service |
| `TELEGRAM_SERVICE_URL` | yes | Backend → Python notify API (`http://127.0.0.1:4001`) |
| `BACKEND_URL` | yes | Python bot → backend for Approve/Reject (`http://127.0.0.1:4000`) |
| `ONESHOT_API_KEY` | for UserOp path | Gasless on-chain finalize/invalidate |
| `SHIELD_MODULE_ADDRESS` | for UserOp path | From `pnpm deploy:sepolia` |
| `RELAYER_PRIVATE_KEY` | for UserOp path | Relayer / deployer key |

Key frontend variables (`apps/frontend/.env.local`):

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Backend URL (`http://localhost:4000`) |
| `NEXT_PUBLIC_SHIELD_RPC_URL` | **FRX RPC proxy** — point MetaMask Sepolia here (`http://localhost:4000/rpc`) |
| `NEXT_PUBLIC_RPC_URL` | Direct Sepolia RPC for wallet reads |
| `NEXT_PUBLIC_CHAIN_ID` | `11155111` |

### 4. Deploy contracts (Smart Account path only)

Skip if you are demoing **EOA RPC firewall only**.

```bash
pnpm deploy:sepolia
```

Copy `SHIELD_MODULE_ADDRESS` and `STORAGE_ADDRESS` into `.env` and `NEXT_PUBLIC_SHIELD_ADDRESS` in `.env.local`.

### 5. Migrate database

```bash
pnpm --filter @frx-shield/backend db:migrate
```

### 6. Run services

```bash
pnpm bootstrap:telegram   # once — Python venv + deps
pnpm dev:telegram         # http://127.0.0.1:4001
pnpm --filter @frx-shield/backend dev   # http://localhost:4000 (+ /rpc proxy)
pnpm --filter @frx-shield/frontend dev  # http://localhost:3000
```

The **Python Telegram sidecar** handles `/start`, `/id`, alert delivery, and inline **Approve** / **Reject** buttons. The Node backend sends notifications over HTTP.

## Demo flow (EOA RPC firewall)

This is the primary hackathon demo path.

1. **Configure RPC** — In MetaMask Sepolia settings, set RPC URL to `http://localhost:4000/rpc` (copy from dashboard **RPC Setup** panel)
2. **Connect wallet** — Dashboard registers your EOA for protection
3. **Link Telegram** — Paste chat ID from bot `/start` command
4. **Send a transaction** — Any outgoing Sepolia tx routes through FRX and enters the **pending queue**
5. **Review** — Dashboard shows risk score, findings, and Venice AI explanation
6. **Telegram alert** — Single alert with **Approve Transaction** / **Reject Transaction**
7. **Approve** → FRX broadcasts the held raw transaction to Sepolia
8. **Reject** → Transaction permanently invalidated; MetaMask pending queue cleared via `wallet_cancelTransaction`

Real-time updates via Socket.IO: `held:update`.

## Demo flow (Smart Account UserOps)

Optional second path using on-chain `FRXShieldModule`:

1. Connect Smart Account + grant **ERC-7715** delegation
2. Submit a UserOp via dashboard test panel
3. Review pending queue with adaptive delay countdown
4. **Approve Execution** → Pimlico bundler submission
5. **Kill Transaction** → on-chain invalidation via 1Shot relayer

## Web app

| Route | Description |
|-------|-------------|
| `/` | Landing page — transaction firewall narrative (Whitepaper v2.0) |
| `/docs` | Technical architecture & whitepaper documentation |
| `/dashboard` | Security console — queue, RPC setup, Telegram link, wallet connect |

## API endpoints

| Route | Method | Purpose |
|-------|--------|---------|
| `/rpc` | POST | **JSON-RPC proxy** — intercepts `eth_sendRawTransaction` for registered EOAs |
| `/wallet/connect` | POST | Register owner EOA (+ optional smart account) |
| `/wallet/delegate` | POST | Persist ERC-7715 delegation metadata |
| `/wallet/profile` | GET | Profile by owner address |
| `/wallet/activity` | GET | Security events timeline |
| `/telegram/link` | POST | Link Telegram chat to wallet |
| `/transactions/held` | GET | EOA held transaction queue |
| `/transaction/held/approve` | POST | Broadcast approved held tx |
| `/transaction/held/deny` | POST | Reject / permanently invalidate held tx |
| `/transaction/submit` | POST | Submit UserOp to gateway (Smart Account path) |
| `/transactions/pending` | GET | UserOp pending queue |
| `/transaction/approve` | POST | Release UserOp to Pimlico |
| `/transaction/kill` | POST | Invalidate UserOp on-chain |
| `/risk/:userOpHash` | GET | Risk assessment lookup |
| `/health` | GET | Service health + mode |

Full spec: [`docs/openapi.yaml`](docs/openapi.yaml)

## Risk scoring

Deterministic findings combine into a weighted score:

| Finding | Weight |
|---------|--------|
| Infinite approval | +4 |
| Unverified contract | +3 |
| Behavioral anomaly | +3 |
| Newly deployed contract | +2 |
| Proxy contract | +2 |

| Score | Threat level |
|-------|--------------|
| 0–3 | LOW |
| 4–6 | MEDIUM |
| 7+ | HIGH |

Venice AI adds human-readable explanations. It does not act as the sole security authority.

For the Smart Account on-chain path, threat level also maps to adaptive delay windows (0s / 20s / 120s) enforced by `FRXShieldModule`.

## Testing

```bash
# Contracts (Foundry)
pnpm contracts:test

# Backend (Vitest)
pnpm --filter @frx-shield/backend test

# Shared package
pnpm --filter @frx-shield/shared test
```

## Verification checklist (EOA demo)

1. MetaMask Sepolia RPC → `http://localhost:4000/rpc`
2. Connect wallet on dashboard — one Telegram "Wallet connected" alert
3. Link Telegram via `/start` bot command
4. Send a Sepolia transaction — appears in held queue as `analyzing` → `held`
5. Venice AI populates explanation + risk score
6. **One** Telegram alert with Approve / Reject buttons
7. **Reject** → removed from queue, MetaMask pending cleared
8. Replay → **Approve** → confirms on Sepolia explorer

Step-by-step demo: [`docs/demo-script.md`](docs/demo-script.md)

## Docker note

`apps/docker/docker-compose.yml` runs Postgres and Redis for local dev. Run backend and frontend locally with `.env` / `.env.local` as described above.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start all apps via Turbo |
| `pnpm dev:telegram` | Telegram Python sidecar only |
| `pnpm bootstrap:telegram` | One-time Python venv setup |
| `pnpm deploy:sepolia` | Deploy Storage, Policy, Shield (+ TestDAI) to Sepolia |
| `pnpm contracts:test` | Run Foundry tests |
| `pnpm --filter @frx-shield/backend db:migrate` | Apply Postgres migrations |

## License

MIT

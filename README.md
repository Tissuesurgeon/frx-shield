# FRX Shield

AI-powered programmable transaction firewall for **MetaMask Smart Accounts** on **Ethereum Sepolia**.

All UserOperations pass through the FRX backend **before** Pimlico submission. On-chain `FRXShieldModule` enforces adaptive delay windows and permanent invalidation. ERC-7715 delegation grants FRX scoped authority to manage execution on the user's smart account.

## What this MVP does

| Capability | Implementation |
|------------|----------------|
| Smart account onboarding | `@metamask/smart-accounts-kit` + wagmi (Sepolia) |
| ERC-7715 delegation | `wallet_grantPermissions` via MetaMask Flask 13.5+ |
| UserOp interception | `POST /transaction/submit` → hold, never direct to bundler |
| On-chain delay queue | `FRXShieldModule` + `PendingTransactionStorage` |
| Risk analysis | Deterministic engine + behavior profile + **Venice AI** (required) |
| User actions | **Approve Execution** / **Kill Transaction** (dashboard + **Telegram**, required) |
| On-chain relayer ops | **1Shot** gasless relay (required; falls back to `RELAYER_PRIVATE_KEY`) |
| Bundler | Pimlico Sepolia (`eth_sendUserOperation` on approve) |

## Deprecated (not used in MVP)

The following remain in the repo for reference only:

- RPC proxy EOA hold path (`apps/backend/src/rpc/` — removed)
- `DemoSmartAccount` / `SmartAccountFactory` as primary account flow
- `held_transactions` table (legacy EOA queue)
- Anvil / local chain 31337 demo defaults

## Architecture

```mermaid
sequenceDiagram
  participant User
  participant MM as MetaMask Smart Account
  participant FE as Next.js Dashboard
  participant GW as FRX UserOp Gateway
  participant Risk as Risk Worker + Venice
  participant TG as Telegram
  participant Shield as FRXShieldModule
  participant Bundler as Pimlico

  User->>FE: Connect + grant ERC-7715 delegation
  User->>FE: Submit USDC approve UserOp
  FE->>GW: POST /transaction/submit
  GW->>Shield: enqueue(smartAccount, target, callData, userOpHash)
  GW->>Risk: BullMQ risk job
  Risk->>TG: Alert + Approve / Kill buttons
  alt Approve Execution
    GW->>Bundler: eth_sendUserOperation
  else Kill Transaction
    GW->>Shield: invalidate(pendingId)
  end
```

See also [`docs/architecture.md`](docs/architecture.md) and [`docs/openapi.yaml`](docs/openapi.yaml).

## Monorepo layout

```
apps/
  backend/     Fastify API, UserOp gateway, BullMQ workers, chain listener
  telegram-bot/ Python Telegram bot + notification API (sidecar)
  frontend/    Next.js dashboard, Smart Accounts Kit, delegation UI
  contracts/   FRXShieldModule, PendingTransactionStorage, RiskPolicyManager
  docker/      Postgres + Redis (local dev)
packages/
  shared/      Zod schemas, risk constants, shared types
scripts/
  deploy-sepolia.sh
  faucet-sepolia.sh
```

## Prerequisites

- **Node.js 20+**, **pnpm 9+**, **Python 3.11+**, **Docker**, **Foundry**
- **MetaMask** with Smart Accounts / ERC-7715 support ([Flask 13.5+](https://metamask.io/flask/) recommended)
- **Sepolia ETH** — [Alchemy faucet](https://www.alchemy.com/faucets/ethereum-sepolia) or [sepoliafaucet.com](https://sepoliafaucet.com/)
- **Sepolia USDC** — [Circle faucet](https://faucet.circle.com/)
- **Pimlico API key** (free tier) — https://dashboard.pimlico.io/
- **Venice AI API key** — https://venice.ai/
- **Telegram bot token** — create via [@BotFather](https://t.me/BotFather)
- **1Shot API key** — https://1shotapi.com/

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

Edit `.env` with your Sepolia values:

| Variable | Required | Purpose |
|----------|----------|---------|
| `CHAIN_ID` | yes | `11155111` (Sepolia) |
| `RPC_HTTP_URL` | yes | Sepolia JSON-RPC |
| `RPC_WS_URL` | optional | WebSocket for chain listener |
| `PIMLICO_API_KEY` | for approve | Pimlico bundler auth |
| `BUNDLER_RPC_URL` | for approve | `https://api.pimlico.io/v2/sepolia/rpc?apikey=...` |
| `SHIELD_MODULE_ADDRESS` | yes | From `pnpm deploy:sepolia` |
| `STORAGE_ADDRESS` | yes | From `pnpm deploy:sepolia` |
| `RELAYER_PRIVATE_KEY` | yes | Enqueues txs, finalizes risk on-chain (1Shot fallback) |
| `VENICE_API_KEY` | yes | AI risk explanations for every held UserOp |
| `TELEGRAM_BOT_TOKEN` | yes | Used by Python `apps/telegram-bot` service |
| `TELEGRAM_SERVICE_URL` | no | Backend → Python notify API (`http://127.0.0.1:4001`) |
| `BACKEND_URL` | no | Python bot → backend for Approve/Kill (`http://127.0.0.1:4000`) |
| `ONESHOT_API_KEY` | yes | Gasless on-chain finalize/invalidate/kill |
| `MOCK_EXTERNALS` | no | Leave `false` — only affects local contract-verification heuristics |

Frontend vars in `apps/frontend/.env.local`:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Backend URL (`http://localhost:4000`) |
| `NEXT_PUBLIC_RPC_URL` | Sepolia RPC for wallet reads |
| `NEXT_PUBLIC_BUNDLER_RPC_URL` | Same Pimlico URL as backend |
| `NEXT_PUBLIC_CHAIN_ID` | `11155111` |
| `NEXT_PUBLIC_USDC_ADDRESS` | Circle Sepolia USDC |
| `NEXT_PUBLIC_SHIELD_ADDRESS` | Same as `SHIELD_MODULE_ADDRESS` |

### 4. Deploy contracts (one-time)

```bash
# RELAYER_PRIVATE_KEY in .env is used automatically (must be funded on Sepolia)
pnpm deploy:sepolia
```

Copy `SHIELD_MODULE_ADDRESS` and `STORAGE_ADDRESS` from the deploy output into `.env` and `NEXT_PUBLIC_SHIELD_ADDRESS` in `.env.local`.

### 5. Migrate database

```bash
pnpm --filter @frx-shield/backend db:migrate
```

### 6. Run

```bash
pnpm --filter @frx-shield/telegram-bot run bootstrap   # once — Python venv + deps
pnpm --filter @frx-shield/telegram-bot run dev       # http://127.0.0.1:4001
pnpm --filter @frx-shield/backend dev           # http://localhost:4000
pnpm --filter @frx-shield/frontend dev         # http://localhost:3000
```

Or from the repo root:

```bash
pnpm dev:telegram   # Telegram sidecar only
pnpm dev            # all turbo dev tasks
```

The **Python Telegram bot** handles `/start`, `/id`, alert delivery, and inline Approve/Kill buttons. The Node backend sends notifications to it over HTTP — this avoids Node.js fetch issues with `api.telegram.org` on some networks.

Open **http://localhost:3000/dashboard**

## User flow

1. **Connect** — MetaMask Smart Account on Sepolia (`SmartAccountConnect`)
2. **Delegate** — Grant ERC-7715 permission to FRX Shield (`DelegationCard`)
3. **Link Telegram** — Paste chat ID, send `/start` to bot (`TelegramLinkCard`)
4. **Submit test tx** — Real USDC infinite `approve` UserOp (`TestTransactionPanel`)
5. **Review queue** — Pending card shows risk score, AI explanation, countdown
6. **Approve Execution** — Releases held UserOp to Pimlico → confirms on Sepolia
7. **Kill Transaction** — On-chain invalidate; UserOp never executes

Real-time updates via Socket.IO: `queue:update`, `timer:tick`, `risk:result`.

## Test tokens (Sepolia)

Run `bash scripts/faucet-sepolia.sh` for faucet URLs and mint helpers.

| Token | Address |
|-------|---------|
| USDC (Circle) | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` |
| WETH9 | `0x7b79995e5f793A07Bc2c331c0E7cdbb2098bB619` |
| Test DAI | Deployed by `pnpm deploy:sepolia` — mint via `cast` (see faucet script) |

Fund your **smart account address** (not just the owner EOA) with Sepolia ETH for gas and USDC for approve tests.

## API endpoints

| Route | Method | Purpose |
|-------|--------|---------|
| `/wallet/connect` | POST | Register owner EOA + smart account |
| `/wallet/delegate` | POST | Persist ERC-7715 delegation metadata |
| `/wallet/profile` | GET | Profile by owner address |
| `/wallet/activity` | GET | Security events + recent txs |
| `/telegram/link` | POST | Link Telegram chat |
| `/transaction/submit` | POST | Submit UserOp to gateway (held) |
| `/transactions/pending` | GET | Pending queue for smart account |
| `/transaction/approve` | POST | Release UserOp to Pimlico |
| `/transaction/kill` | POST | Invalidate on-chain |
| `/risk/:userOpHash` | GET | Risk assessment lookup |

Full spec: [`docs/openapi.yaml`](docs/openapi.yaml)

## Risk & delay policy

| Threat level | Score | On-chain delay |
|--------------|-------|----------------|
| LOW | 0–3 | 0s |
| MEDIUM | 4–6 | 20s |
| HIGH | 7+ | 120s |

Infinite ERC-20 approvals score HIGH by default. Kill permanently invalidates the pending entry — no nonce replacement.

## Testing

```bash
# Contracts (Foundry)
pnpm contracts:test

# Backend (Vitest)
pnpm --filter @frx-shield/backend test

# Shared package
pnpm --filter @frx-shield/shared test
```

## Verification checklist

1. Connect Smart Account on Sepolia dashboard
2. Grant delegation — status shows **Active**
3. Link Telegram — `/start` bot
4. Submit USDC approve UserOp — appears in pending queue with countdown
5. Venice AI populates explanation + risk score
6. Telegram alert with **Approve Execution** / **Kill Transaction**
7. **Kill** → status INVALIDATED, never on Sepolia explorer
8. Replay → **Approve** after delay → Pimlico submits → confirms on Sepolia

Step-by-step demo: [`docs/demo-script.md`](docs/demo-script.md)

## Docker note

`apps/docker/docker-compose.yml` runs Postgres and Redis for local dev. The bundled `backend` and `frontend` service definitions still point at legacy Anvil RPC defaults — for the Sepolia MVP, run backend and frontend locally with `.env` / `.env.local` as described above.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start all apps via Turbo |
| `pnpm deploy:sepolia` | Deploy Storage, Policy, Shield (+ TestDAI) to Sepolia |
| `pnpm contracts:test` | Run Foundry tests |
| `pnpm --filter @frx-shield/backend db:migrate` | Apply Postgres migrations |

## License

MIT

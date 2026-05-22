# FRX Shield — Sepolia Smart Account Demo Script

## Setup

```bash
pnpm install && pnpm --filter @frx-shield/shared build
cp .env.example .env && cp .env.example apps/frontend/.env.local
docker compose -f apps/docker/docker-compose.yml up postgres redis -d
pnpm --filter @frx-shield/backend db:migrate
pnpm deploy:sepolia
pnpm --filter @frx-shield/backend dev &
pnpm --filter @frx-shield/frontend dev &
```

Set real `VENICE_API_KEY`, `TELEGRAM_BOT_TOKEN`, and `ONESHOT_API_KEY` in `.env` before starting the backend.

## Live Demo (5 min)

1. Connect MetaMask Smart Account on Sepolia dashboard
2. Grant FRX Shield ERC-7715 delegation
3. Link Telegram chat ID, `/start` bot
4. Fund smart account with Sepolia USDC (Circle faucet)
5. Submit USDC infinite approve UserOp from dashboard
6. Queue shows ANALYZING → DELAYED with risk score + countdown
7. Telegram alert with Approve Execution / Kill Transaction
8. Kill — INVALIDATED, never on Sepolia explorer
9. Replay — Approve after delay → Pimlico broadcasts to Sepolia

## Faucets

Run `bash scripts/faucet-sepolia.sh` for URLs.

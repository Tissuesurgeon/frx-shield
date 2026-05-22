#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/apps/contracts"

if [ -f "$ROOT/.env" ]; then
  set -a
  # shellcheck source=/dev/null
  source "$ROOT/.env"
  set +a
fi

export DEPLOYER_PRIVATE_KEY="${DEPLOYER_PRIVATE_KEY:-${RELAYER_PRIVATE_KEY:-}}"

if [ -z "$DEPLOYER_PRIVATE_KEY" ]; then
  echo "Missing deploy key: set DEPLOYER_PRIVATE_KEY or RELAYER_PRIVATE_KEY in .env" >&2
  echo "Example: RELAYER_PRIVATE_KEY=0x... pnpm deploy:sepolia" >&2
  exit 1
fi

# Foundry vm.envUint accepts 0x-prefixed hex private keys
if [[ "$DEPLOYER_PRIVATE_KEY" != 0x* ]]; then
  export DEPLOYER_PRIVATE_KEY="0x${DEPLOYER_PRIVATE_KEY}"
fi

forge script script/DeploySepolia.s.sol:DeploySepolia \
  --rpc-url "${RPC_HTTP_URL:-https://ethereum-sepolia-rpc.publicnode.com}" \
  --broadcast --slow -vvv

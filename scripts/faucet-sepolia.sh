#!/usr/bin/env bash
set -euo pipefail

# Sepolia test token faucets and helpers for FRX Shield MVP

echo "=== FRX Shield — Sepolia Test Tokens ==="
echo ""
echo "Sepolia ETH:"
echo "  https://sepoliafaucet.com/"
echo "  https://www.alchemy.com/faucets/ethereum-sepolia"
echo ""
echo "Circle USDC (Sepolia): 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"
echo "  https://faucet.circle.com/"
echo ""
echo "WETH9 (Sepolia): 0x7b79995e5f793A07Bc2c331c0E7cdbb2098bB619"
echo "  Wrap via dashboard or: cast send WETH --value 0.01ether"
echo ""
echo "Test DAI (after deploy:sepolia): mint with relayer key"
echo "  cast send \$TEST_DAI_ADDRESS \"mint(address,uint256)\" \$YOUR_SA 1000000000000000000000 \\"
echo "    --rpc-url \$RPC_HTTP_URL --private-key \$RELAYER_PRIVATE_KEY"
echo ""
echo "Deploy shield infra:"
echo "  DEPLOYER_PRIVATE_KEY=0x... pnpm deploy:sepolia"

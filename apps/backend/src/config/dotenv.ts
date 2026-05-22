import dns from 'node:dns';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Prefer IPv4 — Node fetch can fail when IPv6 routes are broken (common on some LAN/VPN setups).
dns.setDefaultResultOrder('ipv4first');

const monorepoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
);

dotenv.config({ path: path.join(monorepoRoot, '.env') });

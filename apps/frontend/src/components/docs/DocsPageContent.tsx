import Link from 'next/link';
import { DocsCallout } from './DocsCallout';
import { DocsFlowBlock } from './DocsFlowBlock';
import { DocsSection } from './DocsSection';
import { DocsTable } from './DocsTable';

const veniceJson = `{
  "riskScore": 9,
  "threatLevel": "HIGH",
  "humanExplanation": "Unlimited approval detected for a recently deployed contract.",
  "assetImpact": "The contract may transfer all approved USDC from your wallet.",
  "recommendedAction": "REJECT"
}`;

function DocsList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span className="text-accent shrink-0">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function DocsPageContent() {
  return (
    <>
      <header className="docs-page-header">
        <nav className="docs-breadcrumb" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground transition-colors">
            FRX Shield
          </Link>
          <span>/</span>
          <span className="text-foreground">Documentation</span>
        </nav>
        <h1 className="docs-page-title">Technical Architecture &amp; Whitepaper</h1>
        <p className="docs-page-subtitle">
          AI-Powered Transaction Firewall for MetaMask Smart Accounts
        </p>
        <div className="docs-meta">
          <span className="docs-meta-tag">Version 2.0</span>
          <span className="docs-meta-tag">Whitepaper</span>
          <span className="docs-meta-tag">ERC-4337 · ERC-7715</span>
        </div>
      </header>

      <DocsSection id="abstract" title="Abstract" divider={false}>
        <p>
          FRX Shield is a programmable transaction firewall for MetaMask Smart Accounts. Unlike
          traditional wallet security tools that only warn users after a transaction is signed, FRX
          Shield sits directly in the execution path of wallet activity.
        </p>
        <p>
          Every outgoing transaction first passes through the FRX Shield security layer before
          reaching the blockchain. The system intercepts, analyzes, and pauses execution in real
          time. When a transaction is suspicious or requires verification, execution is held in a
          pending queue, the user receives an instant Telegram alert, and must explicitly approve
          or reject the transaction.
        </p>
        <p>
          If approved, the transaction is broadcast on-chain. If rejected, FRX Shield permanently
          invalidates it before execution. This transforms MetaMask Smart Accounts into
          programmable, AI-secured wallets with real-time execution firewalls.
        </p>
      </DocsSection>

      <DocsSection id="introduction" eyebrow="Section 1" title="Introduction">
        <h3 className="text-lg font-semibold text-foreground">1.1 The problem with current wallet security</h3>
        <p>
          Current Web3 wallets operate on an immediate execution model: the user signs a transaction,
          it broadcasts instantly, and the blockchain executes it permanently. This model is
          fundamentally unsafe because users cannot interpret raw calldata, approvals are often
          irreversible, malicious contracts disguise intent, and phishing interfaces trick users
          into signing dangerous permissions.
        </p>
        <p>
          Existing security tools — blacklist warnings, scam detection, approval revocation
          utilities, browser extensions — are mostly reactive. They do not control execution
          itself. Once a transaction is signed and broadcast, it is usually irreversible.
        </p>

        <h3 className="mt-8 text-lg font-semibold text-foreground">1.2 The core FRX Shield philosophy</h3>
        <p>
          FRX Shield changes the execution model entirely. Instead of User → Blockchain, it
          introduces User → FRX Shield Firewall Layer → Blockchain. Every outgoing transaction must
          first pass through the security gateway before it can be broadcast on-chain.
        </p>
        <DocsCallout variant="accent" title="Execution path">
          <p className="text-center font-medium text-foreground">
            User <span className="text-accent">→</span> FRX Shield Firewall{' '}
            <span className="text-accent">→</span> Blockchain
          </p>
        </DocsCallout>
      </DocsSection>

      <DocsSection id="core-concept" eyebrow="Section 2" title="Core system concept">
        <p>
          FRX Shield acts as a transaction firewall and execution gateway for MetaMask Smart
          Accounts. All outgoing transactions route through FRX Shield RPC infrastructure, where
          the system intercepts transactions, analyzes risk, pauses execution, and requests user
          confirmation through Telegram.
        </p>
        <p>
          After confirmation, FRX Shield either broadcasts the approved transaction on-chain or
          permanently invalidates a rejected one. This creates a real-time transaction approval
          firewall — not a post-sign warning layer.
        </p>
      </DocsSection>

      <DocsSection id="workflow" eyebrow="Section 3" title="High-level workflow">
        <div className="grid gap-6 lg:grid-cols-2 not-prose">
          <DocsFlowBlock
            title="Traditional wallet flow"
            steps={[
              'User signs transaction',
              'Transaction broadcasts immediately',
              'Blockchain executes permanently',
            ]}
            footnote="Problem: no security checkpoint exists between signing and execution."
          />
          <DocsFlowBlock
            title="FRX Shield wallet flow"
            steps={[
              'User initiates transaction',
              'Routes through FRX Shield RPC',
              'Intercepted and analyzed',
              'Execution paused (pending queue)',
              'Telegram approval request sent',
              'User approves or rejects',
              'Approved → broadcast · Rejected → invalidated',
            ]}
          />
        </div>
      </DocsSection>

      <DocsSection id="architecture" eyebrow="Section 4" title="Core architecture">
        <p>FRX Shield consists of five primary layers:</p>
        <div className="not-prose mt-6">
          <DocsTable
            columns={['Layer', 'Responsibility']}
            rows={[
              ['Smart Account Layer', 'Wallet execution control via ERC-4337 and ERC-7715'],
              ['FRX Shield RPC Layer', 'Transaction interception gateway for all outgoing transactions'],
              ['Security Engine', 'Deterministic transaction analysis — approvals, contracts, behavior'],
              ['AI Layer', 'Venice AI human-readable threat explanation from raw calldata'],
              ['Messaging Layer', 'Telegram approval workflow with inline Approve / Reject actions'],
            ]}
          />
        </div>
      </DocsSection>

      <DocsSection id="rpc-layer" eyebrow="Section 5" title="FRX Shield RPC layer">
        <h3 className="text-lg font-semibold text-foreground">5.1 Core firewall architecture</h3>
        <p>
          The FRX Shield RPC layer is the heart of the system. All outgoing wallet transactions
          route through FRX-controlled RPC infrastructure — functioning as a network firewall,
          transaction proxy, and programmable execution gateway. Instead of broadcasting directly to
          network RPC nodes, transactions first enter the FRX Shield execution pipeline.
        </p>

        <h3 className="mt-8 text-lg font-semibold text-foreground">5.2 Transaction interception pipeline</h3>
        <p>
          When a user signs a transaction, it is not immediately broadcast. FRX Shield intercepts
          calldata, target address, token approvals, value transfers, function selectors, gas
          parameters, and execution intent. The transaction enters a temporary pending execution
          state.
        </p>

        <h3 className="mt-8 text-lg font-semibold text-foreground">5.3 Pending execution queue</h3>
        <p>
          Each intercepted transaction is placed into the FRX Shield pending queue, which stores
          transaction hash, calldata, wallet address, target contract, approval amounts, risk
          score, AI analysis, execution timestamp, and approval status. The transaction remains
          inactive until the user approves or rejects it.
        </p>
        <DocsList
          items={[
            'Transaction hash and calldata',
            'Wallet and target contract addresses',
            'Approval amounts and risk score',
            'AI analysis and approval status',
          ]}
        />
      </DocsSection>

      <DocsSection id="smart-accounts" eyebrow="Section 6" title="Smart account integration">
        <h3 className="text-lg font-semibold text-foreground">6.1 MetaMask Smart Accounts</h3>
        <p>
          FRX Shield integrates directly with MetaMask Smart Accounts using ERC-4337 account
          abstraction and ERC-7715 delegated execution permissions. This allows FRX Shield to
          manage execution flow, hold transactions, release approved transactions, and invalidate
          rejected ones.
        </p>

        <h3 className="mt-8 text-lg font-semibold text-foreground">6.2 Delegated execution permissions</h3>
        <p>
          Users grant FRX Shield execution mediation permissions. This is a non-custodial model —
          critical for trust and security.
        </p>
        <div className="not-prose mt-6 grid gap-4 md:grid-cols-2">
          <DocsCallout title="FRX Shield does NOT gain">
            <DocsList
              items={[
                'Wallet custody or private key access',
                'Unrestricted transfer authority',
                'Ability to bypass wallet permissions',
              ]}
            />
          </DocsCallout>
          <DocsCallout variant="accent" title="FRX Shield does gain authority to">
            <DocsList
              items={[
                'Temporarily hold execution in the pending queue',
                'Manage transaction queue state',
                'Broadcast approved transactions on-chain',
                'Permanently invalidate rejected transactions',
              ]}
            />
          </DocsCallout>
        </div>
      </DocsSection>

      <DocsSection id="security-engine" eyebrow="Section 7" title="Security analysis engine">
        <h3 className="text-lg font-semibold text-foreground">7.1 Deterministic analysis</h3>
        <p>
          FRX Shield first performs hardcoded deterministic checks before any AI interpretation.
          These objective signals drive the risk score.
        </p>
        <div className="not-prose mt-6 grid gap-4 md:grid-cols-3">
          <DocsCallout title="Approval risks">
            <DocsList items={['Infinite approvals', 'Abnormal allowances', 'Token drain patterns']} />
          </DocsCallout>
          <DocsCallout title="Contract risks">
            <DocsList
              items={[
                'Unverified contracts',
                'Newly deployed contracts',
                'Proxy contracts',
                'Suspicious bytecode patterns',
              ]}
            />
          </DocsCallout>
          <DocsCallout title="Behavioral risks">
            <DocsList
              items={[
                'Unusual protocol interaction',
                'Abnormal wallet behavior',
                'Transaction anomalies',
              ]}
            />
          </DocsCallout>
        </div>

        <h3 className="mt-10 text-lg font-semibold text-foreground">7.2 Risk scoring</h3>
        <div className="not-prose mt-6 grid gap-6 lg:grid-cols-2">
          <DocsTable
            title="Finding weights"
            columns={['Threat', 'Score']}
            rows={[
              ['Infinite approval', '+4'],
              ['Unverified contract', '+3'],
              ['Behavioral anomaly', '+3'],
              ['Newly deployed contract', '+2'],
              ['Proxy contract', '+2'],
            ]}
          />
          <DocsTable
            title="Threat classification"
            columns={['Score', 'Threat level']}
            rows={[
              ['0–3', 'LOW'],
              ['4–6', 'MEDIUM'],
              ['7+', 'HIGH'],
            ]}
          />
        </div>
      </DocsSection>

      <DocsSection id="venice-ai" eyebrow="Section 8" title="Venice AI interpretation layer">
        <p>
          Venice AI acts as a transaction reasoning engine. It converts raw calldata, token
          approvals, and contract interactions into human-readable security explanations — for
          example: &ldquo;This transaction grants unlimited USDC approval to an unverified contract
          deployed two hours ago.&rdquo;
        </p>
        <p>
          Venice explains and recommends; it does not act as the sole security authority.
          Deterministic checks always run first.
        </p>
        <pre className="not-prose">{veniceJson}</pre>
      </DocsSection>

      <DocsSection id="telegram" eyebrow="Section 9" title="Telegram approval system">
        <h3 className="text-lg font-semibold text-foreground">9.1 Real-time security alerts</h3>
        <p>
          When FRX Shield intercepts a transaction, a Telegram alert is instantly triggered with
          full risk context and inline actions.
        </p>
        <DocsCallout variant="accent" title="Example Telegram alert" className="not-prose font-sans">
          <p className="font-semibold text-foreground">🛡️ FRX SHIELD ALERT</p>
          <p className="mt-2 font-medium text-warning">⚠️ High Risk Transaction Detected</p>
          <p className="mt-2">
            📊 Risk Score: <strong className="text-danger">9/10 — HIGH</strong>
          </p>
          <div className="mt-3">
            <p className="font-medium text-warning">⚠️ Findings:</p>
            <DocsList
              items={[
                'Infinite approval detected',
                'Contract unverified',
                'Recently deployed contract',
              ]}
            />
          </div>
          <p className="mt-3">
            💰 Asset Impact: This contract could transfer ALL approved USDC from your wallet.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="docs-meta-tag text-accent">✅ Approve Transaction</span>
            <span className="docs-meta-tag text-danger">🛑 Reject Transaction</span>
          </div>
        </DocsCallout>

        <h3 className="mt-10 text-lg font-semibold text-foreground">9.2 Execution control</h3>
        <div className="not-prose mt-4 grid gap-4 md:grid-cols-2">
          <DocsCallout variant="accent" title="If approved">
            <DocsList
              items={[
                'Releases transaction from pending queue',
                'Broadcasts transaction on-chain',
                'Updates execution status in dashboard',
              ]}
            />
          </DocsCallout>
          <DocsCallout variant="warning" title="If rejected">
            <DocsList
              items={[
                'Permanently invalidates the transaction',
                'Removes transaction from queue',
                'Prevents blockchain broadcast — transaction never reaches the chain',
              ]}
            />
          </DocsCallout>
        </div>
      </DocsSection>

      <DocsSection id="dashboard" eyebrow="Section 11" title="Real-time dashboard">
        <p>
          The dashboard acts as a transaction security control center. It provides a live pending
          transaction queue, wallet activity monitoring, transaction history, AI risk explanations,
          execution status tracking, and Telegram linkage status.
        </p>
        <p>
          Real-time updates occur via WebSockets, Socket.IO, and blockchain subscriptions — keeping
          the queue and activity timeline synchronized with the FRX Shield backend.
        </p>
      </DocsSection>

      <DocsSection id="gasless" eyebrow="Section 12" title="Gasless execution infrastructure">
        <p>
          FRX Shield integrates 1Shot relayer infrastructure to enable gasless transaction release,
          gasless invalidation, and emergency execution handling. Even if the wallet lacks gas, the
          user can still approve, reject, or invalidate pending transactions.
        </p>
      </DocsSection>

      <DocsSection id="security-model" eyebrow="Section 13" title="Security model">
        <p>FRX Shield is non-custodial. The system:</p>
        <DocsList
          items={[
            'Cannot steal user funds',
            'Cannot extract private keys',
            'Cannot bypass wallet permissions',
          ]}
        />
        <p className="mt-4">
          FRX Shield only controls execution routing and transaction gating. Users remain the final
          execution authority — every held transaction requires explicit approval or rejection.
        </p>
      </DocsSection>

      <DocsSection id="deployment" eyebrow="Section 14" title="Network architecture & deployment">
        <h3 className="text-lg font-semibold text-foreground">Network-agnostic architecture</h3>
        <p>
          FRX Shield is designed to function on Ethereum mainnet, Layer 2 networks, and
          ERC-4337-compatible ecosystems. The protocol architecture itself is network independent.
        </p>
        <p>Supported future deployment targets include:</p>
        <DocsList
          items={['Ethereum Mainnet', 'Base', 'Arbitrum', 'Optimism', 'Polygon', 'Other ERC-4337 ecosystems']}
        />

        <h3 className="mt-10 text-lg font-semibold text-foreground">Hackathon deployment environment</h3>
        <DocsCallout variant="accent" title="Hackathon deployment environment">
          <p>
            The FRX Shield hackathon MVP is deployed on{' '}
            <strong className="text-foreground">Ethereum Sepolia testnet</strong> for development,
            testing, live demonstrations, and smart account experimentation. Sepolia allows the
            system to demonstrate real ERC-4337 UserOperations, real transaction interception, real
            smart account execution control, and real Telegram approval workflows — without
            requiring mainnet funds.
          </p>
          <p className="font-medium text-accent">
            Sepolia is demonstration infrastructure, not the product&apos;s network scope. The FRX
            Shield architecture is designed for production deployment across mainnet and L2
            ecosystems.
          </p>
        </DocsCallout>
      </DocsSection>

      <DocsSection id="roadmap" eyebrow="Section 15" title="Future expansion">
        <h3>Multi-chain firewall support</h3>
        <DocsList items={['Base', 'Arbitrum', 'Optimism', 'Polygon']} />
        <h3>DAO treasury security</h3>
        <DocsList
          items={[
            'Multisig execution delays',
            'Governance transaction review',
            'Treasury transaction firewalls',
          ]}
        />
        <h3>Wallet integrations</h3>
        <DocsList items={['Safe', 'Rabby', 'Coinbase Smart Wallet']} />
        <h3>Browser extension</h3>
        <DocsList items={['Live browser phishing detection', 'Wallet execution overlays']} />
      </DocsSection>

      <DocsSection id="conclusion" title="Conclusion">
        <p>
          FRX Shield introduces a new wallet security paradigm: programmable transaction firewalls
          for smart accounts. Instead of trusting users to manually inspect complex transactions,
          FRX Shield inserts a programmable AI-secured approval layer between the wallet and the
          blockchain.
        </p>
        <p>
          Every outgoing transaction passes through FRX Shield, undergoes security analysis, requires
          explicit approval, and only then reaches on-chain execution. The result is safer wallet
          interactions, reduced phishing risk, and programmable execution security.
        </p>
        <DocsCallout title="Prototype & demonstration environment">
          <p>
            The current implementation uses Sepolia testnet exclusively for safe testing, rapid
            development, and hackathon demonstration purposes. The underlying FRX Shield architecture
            is designed for eventual deployment on production blockchain networks supporting ERC-4337
            account abstraction, programmable smart accounts, and delegated execution policies.
          </p>
        </DocsCallout>
      </DocsSection>
    </>
  );
}

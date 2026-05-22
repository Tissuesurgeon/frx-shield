import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const approvalRisks = [
  'Infinite approvals',
  'Abnormal allowances',
  'Token drain patterns',
];

const contractRisks = [
  'Unverified contracts',
  'Newly deployed contracts',
  'Proxy contracts',
  'Suspicious bytecode patterns',
];

const behavioralRisks = [
  'Unusual protocol interaction',
  'Abnormal wallet behavior',
  'Transaction anomalies',
];

const veniceJson = `{
  "riskScore": 9,
  "threatLevel": "HIGH",
  "humanExplanation": "Unlimited approval detected
    for a recently deployed contract.",
  "assetImpact": "The contract may transfer
    all approved USDC from your wallet.",
  "recommendedAction": "REJECT"
}`;

export function RiskEngineSection() {
  return (
    <section id="risk-engine" className="py-20 md:py-28 bg-surface-1/30">
      <div className="section-container">
        <SectionHeading
          eyebrow="Hybrid Intelligence"
          title="Deterministic rules + AI interpretation"
          description="Objective signals first. Venice AI explains — it never acts as the sole security authority."
        />
        <div className="mt-16 grid gap-8 lg:grid-cols-2">
          <Card>
            <Badge variant="accent" className="mb-4">
              Layer 1 — Deterministic Engine
            </Badge>
            <h3 className="text-lg font-semibold">Hardcoded security checks</h3>
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="font-medium text-foreground">Approval risks</p>
                <ul className="mt-1 space-y-1 text-muted">
                  {approvalRisks.map((c) => (
                    <li key={c} className="flex gap-2">
                      <span className="text-accent">✓</span>
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-foreground">Contract risks</p>
                <ul className="mt-1 space-y-1 text-muted">
                  {contractRisks.map((c) => (
                    <li key={c} className="flex gap-2">
                      <span className="text-accent">✓</span>
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-foreground">Behavioral risks</p>
                <ul className="mt-1 space-y-1 text-muted">
                  {behavioralRisks.map((c) => (
                    <li key={c} className="flex gap-2">
                      <span className="text-accent">✓</span>
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
          <Card glow>
            <Badge variant="warning" className="mb-4">
              Layer 2 — Venice AI
            </Badge>
            <h3 className="text-lg font-semibold">Transaction reasoning engine</h3>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Venice converts raw calldata, token approvals, and contract interactions into
              human-readable security explanations for dashboards and Telegram alerts.
            </p>
            <pre className="mt-6 overflow-x-auto rounded-xl bg-surface-0 p-4 font-mono text-xs text-warning/90 whitespace-pre-wrap">
              {veniceJson}
            </pre>
          </Card>
        </div>
      </div>
    </section>
  );
}

import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';

const layers = [
  {
    layer: 'Smart Account Layer',
    responsibility: 'Wallet execution control via ERC-4337 and ERC-7715 delegated permissions',
  },
  {
    layer: 'FRX Shield RPC Layer',
    responsibility: 'Transaction interception gateway — all outgoing txs route through FRX infrastructure',
  },
  {
    layer: 'Security Engine',
    responsibility: 'Deterministic analysis — approvals, contracts, behavioral anomalies',
  },
  {
    layer: 'AI Layer',
    responsibility: 'Venice AI human-readable threat explanation from raw calldata',
  },
  {
    layer: 'Messaging Layer',
    responsibility: 'Telegram approval workflow with inline Approve / Reject actions',
  },
];

export function ArchitectureLayersSection() {
  return (
    <section id="architecture" className="py-20 md:py-28 bg-surface-1/30">
      <div className="section-container">
        <SectionHeading
          eyebrow="Architecture"
          title="Five layers of programmable security"
          description="On-chain enforcement meets off-chain intelligence — the RPC layer is the heart of the transaction firewall."
        />
        <div className="mt-12 overflow-hidden rounded-2xl glass-panel">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border/60 text-muted">
                <th className="px-6 py-4 font-medium">Layer</th>
                <th className="px-6 py-4 font-medium">Responsibility</th>
              </tr>
            </thead>
            <tbody>
              {layers.map((row) => (
                <tr key={row.layer} className="border-b border-border/40 last:border-0">
                  <td className="px-6 py-4 font-semibold text-accent">{row.layer}</td>
                  <td className="px-6 py-4 text-muted">{row.responsibility}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Card className="mt-8">
          <h3 className="font-semibold">FRX Shield RPC — transaction interception pipeline</h3>
          <p className="mt-2 text-sm text-muted leading-relaxed">
            When a user signs a transaction, it is not immediately broadcast. FRX Shield intercepts
            calldata, target address, token approvals, value transfers, function selectors, and gas
            parameters — then places the transaction into the{' '}
            <strong className="text-foreground">pending execution queue</strong> until you approve
            or reject it.
          </p>
          <ul className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
            {[
              'Transaction hash & calldata',
              'Wallet & target contract',
              'Approval amounts & risk score',
              'AI analysis & approval status',
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-accent">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}

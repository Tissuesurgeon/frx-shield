import { XCircle, CheckCircle2 } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';

const traditionalSteps = [
  'User signs transaction',
  'Transaction broadcasts immediately',
  'Blockchain executes permanently',
];

const frxSteps = [
  'User initiates transaction',
  'Routes through FRX Shield RPC',
  'FRX intercepts and analyzes risk',
  'Execution paused in pending queue',
  'Telegram approval request sent',
  'User approves or rejects',
  'Approved → broadcast · Rejected → permanently invalidated',
];

export function FlowComparisonSection() {
  return (
    <section className="py-20 md:py-28">
      <div className="section-container">
        <SectionHeading
          eyebrow="Execution Flow"
          title="Traditional wallets vs FRX Shield"
          description="No security checkpoint exists between signing and execution in today's wallet architecture."
        />
        <div className="mt-16 grid gap-8 md:grid-cols-2">
          <Card className="border-danger/20">
            <div className="mb-4 flex items-center gap-2 text-danger">
              <XCircle className="h-5 w-5" />
              <h3 className="font-semibold">Traditional wallet flow</h3>
            </div>
            <ol className="space-y-4">
              {traditionalSteps.map((step, i) => (
                <li key={step} className="flex gap-3 text-sm">
                  <span className="font-mono text-xs text-danger">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-muted">{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-6 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-xs text-muted">
              Problem: no checkpoint between signing and execution. Once broadcast, transactions are
              usually irreversible.
            </p>
          </Card>
          <Card glow className="border-success/20">
            <div className="mb-4 flex items-center gap-2 text-success">
              <CheckCircle2 className="h-5 w-5" />
              <h3 className="font-semibold">FRX Shield flow</h3>
            </div>
            <ol className="space-y-3">
              {frxSteps.map((step, i) => (
                <li key={step} className="flex gap-3 text-sm">
                  <span className="font-mono text-xs text-accent">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-muted">{step}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </section>
  );
}

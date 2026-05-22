import { XCircle, CheckCircle2 } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';

const threats = [
  'Phishing contracts',
  'Malicious token approvals',
  'Wallet drainers',
  'Fake routers',
  'Scam permit signatures',
  'Social engineering attacks',
];

const reactive = [
  'Blacklist warnings after signing',
  'Scam detection that does not block execution',
  'Approval revocation tools — after the fact',
  'Browser extensions that cannot control broadcast',
];

export function ProblemSection() {
  return (
    <section id="problem" className="py-20 md:py-28">
      <div className="section-container">
        <SectionHeading
          eyebrow="The Problem"
          title="Current wallet security reacts too late"
          description="The standard flow is sign → broadcast instantly → execute permanently. Users cannot interpret raw calldata, and once signed, transactions are usually irreversible."
        />
        <div className="mt-16 grid gap-8 md:grid-cols-2">
          <Card className="border-danger/20">
            <div className="mb-4 flex items-center gap-2 text-danger">
              <XCircle className="h-5 w-5" />
              <h3 className="font-semibold">Reactive security tools</h3>
            </div>
            <ul className="space-y-3 text-sm text-muted">
              {reactive.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-danger">×</span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">
              These systems fail because they do not control execution itself.
            </p>
          </Card>
          <Card glow className="border-success/20">
            <div className="mb-4 flex items-center gap-2 text-success">
              <CheckCircle2 className="h-5 w-5" />
              <h3 className="font-semibold">FRX Shield — programmable firewall</h3>
            </div>
            <p className="mb-4 text-sm text-muted">
              FRX Shield controls execution routing — not just warnings. Every outgoing transaction
              must pass through the security gateway before it can reach the blockchain.
            </p>
            <ul className="space-y-2 text-sm">
              {threats.map((item) => (
                <li key={item} className="flex gap-2 text-muted">
                  <span className="text-accent">→</span>
                  Intercepts: {item}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}

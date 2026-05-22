import { Shield, Lock, KeyRound } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';

const doesNot = [
  'Wallet custody or private key access',
  'Unrestricted transfer authority',
  'Bypassing wallet permissions',
];

const doesDo = [
  'Temporarily hold execution in pending queue',
  'Manage transaction queue state',
  'Broadcast approved transactions on-chain',
  'Permanently invalidate rejected transactions',
];

export function SmartAccountSection() {
  return (
    <section className="py-20 md:py-28">
      <div className="section-container">
        <SectionHeading
          eyebrow="Smart Account Integration"
          title="Non-custodial execution mediation"
          description="FRX Shield integrates with MetaMask Smart Accounts using ERC-4337 account abstraction and ERC-7715 delegated execution permissions."
        />
        <div className="mt-16 grid gap-8 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <Shield className="mb-4 h-8 w-8 text-accent" />
            <h3 className="font-semibold">Delegated permissions</h3>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Users grant FRX Shield execution mediation permissions — authority to hold, release, and
              invalidate transactions in the queue. Not custody of funds.
            </p>
          </Card>
          <Card className="border-danger/20 lg:col-span-1">
            <Lock className="mb-4 h-8 w-8 text-danger" />
            <h3 className="font-semibold">FRX Shield does NOT</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {doesNot.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-danger">×</span>
                  {item}
                </li>
              ))}
            </ul>
          </Card>
          <Card glow className="border-success/20 lg:col-span-1">
            <KeyRound className="mb-4 h-8 w-8 text-success" />
            <h3 className="font-semibold">FRX Shield CAN</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {doesDo.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-success">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <p className="mt-8 text-center text-sm text-muted max-w-2xl mx-auto">
          Users remain the final execution authority. FRX Shield only controls execution routing and
          transaction gating — a non-custodial security model built for trust.
        </p>
      </div>
    </section>
  );
}

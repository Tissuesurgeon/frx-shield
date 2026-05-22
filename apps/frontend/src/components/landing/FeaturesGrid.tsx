import {
  Network,
  Clock,
  Brain,
  MessageSquare,
  LayoutDashboard,
  Zap,
} from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';

const features = [
  {
    icon: Network,
    title: 'FRX Shield RPC Firewall',
    description:
      'All outgoing wallet transactions route through FRX-controlled RPC infrastructure — acting as a programmable execution gateway before on-chain broadcast.',
  },
  {
    icon: Clock,
    title: 'Pending Execution Queue',
    description:
      'Intercepted transactions enter a held state with calldata, risk score, AI analysis, and approval status — inactive until you decide.',
  },
  {
    icon: Brain,
    title: 'Hybrid Risk Engine',
    description:
      'Deterministic rule checks run first; Venice AI converts raw calldata into human-readable threat explanations.',
  },
  {
    icon: MessageSquare,
    title: 'Telegram Approval Workflow',
    description:
      'Instant mobile alerts with risk summary, asset impact, and inline Approve Transaction / Reject Transaction controls.',
  },
  {
    icon: LayoutDashboard,
    title: 'Real-Time Security Dashboard',
    description:
      'Live pending transaction queue, wallet activity monitoring, AI explanations, and Telegram link status via WebSocket sync.',
  },
  {
    icon: Zap,
    title: 'Gasless Execution Control',
    description:
      '1Shot relayer infrastructure enables gasless transaction release and invalidation — approve or reject even without wallet gas.',
  },
];

export function FeaturesGrid() {
  return (
    <section id="features" className="py-20 md:py-28">
      <div className="section-container">
        <SectionHeading
          eyebrow="Platform Capabilities"
          title="A complete transaction approval firewall"
          description="Every layer works together to pause, analyze, and gate execution before it reaches the blockchain."
        />
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="group hover:border-accent/30 transition-colors">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent group-hover:bg-accent/20 transition-colors">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-foreground">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">{feature.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

import { Blocks, LayoutDashboard, Zap } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';

const platforms = [
  {
    icon: Blocks,
    title: 'Real on-chain infrastructure',
    description:
      'FRX Shield operates against live blockchain activity — real native assets, real ERC-20 tokens, real UserOperations, and real MetaMask Smart Accounts. No fake transaction simulations.',
  },
  {
    icon: LayoutDashboard,
    title: 'Security control center',
    description:
      'The dashboard provides a live pending transaction queue, wallet activity monitoring, AI risk explanations, execution status tracking, and Telegram linkage — updated in real time via WebSockets.',
  },
  {
    icon: Zap,
    title: 'Gasless execution control',
    description:
      '1Shot relayer infrastructure enables gasless transaction release and invalidation. Even if your wallet lacks gas, you can still approve or reject pending transactions.',
  },
];

export function PlatformSection() {
  return (
    <section id="platform" className="py-20 md:py-28">
      <div className="section-container">
        <SectionHeading
          eyebrow="Live Infrastructure"
          title="Built on real blockchain activity"
          description="Every component runs end-to-end — from RPC interception to dashboard sync and gasless relayer actions."
        />
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {platforms.map((item) => (
            <Card key={item.title} className="h-full">
              <item.icon className="mb-4 h-8 w-8 text-accent" />
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">{item.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

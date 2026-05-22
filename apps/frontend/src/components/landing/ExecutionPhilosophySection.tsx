import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function ExecutionPhilosophySection() {
  return (
    <section className="py-20 md:py-28 bg-surface-1/30">
      <div className="section-container">
        <SectionHeading
          eyebrow="Core Philosophy"
          title="A new execution model for wallet security"
          description="FRX Shield introduces a programmable security gateway between the wallet and the blockchain."
        />
        <div className="mt-12 flex flex-col items-center">
          <div className="flex w-full max-w-3xl flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-6">
            <div className="glass-panel rounded-xl px-6 py-4 text-center">
              <p className="text-sm font-semibold">User</p>
              <p className="mt-1 text-xs text-muted">Initiates transaction</p>
            </div>
            <ArrowRight className="hidden h-5 w-5 shrink-0 text-accent sm:block" />
            <div className="glass-panel glow-border rounded-xl px-6 py-4 text-center">
              <p className="text-sm font-semibold text-accent">FRX Shield Firewall</p>
              <p className="mt-1 text-xs text-muted">Intercept · analyze · pause</p>
            </div>
            <ArrowRight className="hidden h-5 w-5 shrink-0 text-accent sm:block" />
            <div className="glass-panel rounded-xl px-6 py-4 text-center">
              <p className="text-sm font-semibold">Blockchain</p>
              <p className="mt-1 text-xs text-muted">Only after approval</p>
            </div>
          </div>
          <p className="mt-8 max-w-2xl text-center text-sm text-muted leading-relaxed">
            Instead of User → Blockchain, every outgoing transaction must first pass through the FRX
            Shield security firewall. Suspicious transactions are paused, analyzed, and held in a
            pending queue until you explicitly approve or reject them.
          </p>
        </div>
      </div>
    </section>
  );
}

import { Button } from '@/components/ui/Button';

export function CTASection() {
  return (
    <section className="py-20 md:py-28">
      <div className="section-container">
        <div className="relative overflow-hidden rounded-3xl glass-panel glow-border px-8 py-16 text-center md:px-16">
          <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-indigo-500/5" />
          <div className="relative">
            <h2 className="text-3xl font-bold md:text-4xl">
              Programmable transaction firewalls for{' '}
              <span className="text-gradient">MetaMask Smart Accounts</span>
            </h2>
            <p className="mt-4 text-muted max-w-xl mx-auto leading-relaxed">
              FRX Shield inserts a programmable AI-secured approval layer between your wallet and
              the blockchain. Every outgoing transaction passes through analysis, requires explicit
              approval, and only then reaches execution.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Button size="lg" href="/dashboard">
                Launch Dashboard
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

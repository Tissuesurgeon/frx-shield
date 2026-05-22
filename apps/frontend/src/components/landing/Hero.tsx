'use client';

import { motion } from 'framer-motion';
import { Shield, Pause, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 md:pt-40 md:pb-28">
      <div className="section-container">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Badge variant="accent" className="mb-6">
              MetaMask Smart Accounts · ERC-4337 · ERC-7715
            </Badge>
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
              <span className="text-gradient">AI-Powered Transaction Firewall</span>
              <br />
              for MetaMask Smart Accounts
            </h1>
            <p className="mt-6 text-lg text-muted leading-relaxed">
              FRX Shield sits directly in the execution path of wallet activity. Every outgoing
              transaction passes through the security layer first — intercepted, analyzed, and
              paused until you explicitly approve or reject via Telegram or the dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button size="lg" href="/dashboard">
                Launch Dashboard
              </Button>
              <Button size="lg" variant="secondary" href="#how-it-works">
                See how it works
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative flex items-center justify-center"
          >
            <div className="relative h-80 w-80">
              <motion.div
                animate={{ scale: [1, 1.08, 1], opacity: [0.4, 0.7, 0.4] }}
                transition={{ repeat: Infinity, duration: 3 }}
                className="absolute inset-0 rounded-full bg-accent/20 blur-3xl"
              />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
                className="absolute inset-4 rounded-full border border-dashed border-accent/30"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex h-32 w-32 items-center justify-center rounded-3xl glass-panel glow-border">
                  <Shield className="h-16 w-16 text-accent" />
                </div>
              </div>
              <FloatingChip icon={AlertTriangle} label="Risk 9/10" className="left-0 top-8" delay={0} />
              <FloatingChip icon={Pause} label="Execution Paused" className="right-0 top-16" delay={0.5} />
              <FloatingChip
                icon={CheckCircle2}
                label="Approve / Reject"
                className="bottom-8 left-1/2 -translate-x-1/2"
                delay={1}
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function FloatingChip({
  icon: Icon,
  label,
  className,
  delay,
}: {
  icon: typeof Shield;
  label: string;
  className?: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: [0, -6, 0] }}
      transition={{ opacity: { delay, duration: 0.5 }, y: { repeat: Infinity, duration: 4, delay } }}
      className={`absolute flex items-center gap-2 rounded-full glass-panel px-4 py-2 text-xs font-medium ${className}`}
    >
      <Icon className="h-3.5 w-3.5 text-accent" />
      {label}
    </motion.div>
  );
}

import Link from 'next/link';
import { Shield } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

const techBadges = [
  'ERC-4337',
  'ERC-7715',
  'Venice AI',
  'Telegram',
  '1Shot',
];

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-surface-1/50">
      <div className="section-container py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-accent" />
              <span className="font-semibold">FRX Shield</span>
            </div>
            <p className="mt-2 max-w-sm text-sm text-muted leading-relaxed">
              AI-powered transaction firewall for MetaMask Smart Accounts. Programmable
              pre-execution defense — intercept, analyze, approve or reject before broadcast.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {techBadges.map((badge) => (
              <Badge key={badge}>{badge}</Badge>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-4 border-t border-border/40 pt-8 text-sm text-muted sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} FRX Shield. Whitepaper v2.0 · Hackathon MVP.</p>
          <div className="flex gap-6">
            <Link href="/docs" className="hover:text-foreground">
              Documentation
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

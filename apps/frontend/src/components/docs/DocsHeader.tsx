import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function DocsHeader() {
  return (
    <header className="docs-header fixed inset-x-0 top-0 z-50 h-14 border-b border-border/60 bg-surface-1/90 backdrop-blur-xl">
      <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-4 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 border border-accent/20">
              <Shield className="h-4 w-4 text-accent" />
            </div>
            <span className="hidden font-semibold tracking-tight sm:inline">FRX Shield</span>
          </Link>
          <span className="text-border/80">/</span>
          <span className="truncate text-sm font-medium text-foreground">Documentation</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/"
            className="hidden items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors sm:flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <Button size="sm" href="/dashboard">
            Dashboard
          </Button>
        </div>
      </div>
    </header>
  );
}

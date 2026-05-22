'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Shield, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

const navLinks = [
  { href: '/#problem', label: 'Problem' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#architecture', label: 'Architecture' },
  { href: '/#risk-engine', label: 'Risk Engine' },
  { href: '/#telegram', label: 'Telegram' },
  { href: '/#platform', label: 'Platform' },
  { href: '/docs', label: 'Docs' },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 glass-panel">
      <div className="section-container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 border border-accent/20">
            <Shield className="h-5 w-5 text-accent" />
          </div>
          <span className="font-semibold tracking-tight">FRX Shield</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-muted hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Button size="sm" href="/dashboard">
            Launch Dashboard
          </Button>
        </div>

        <button
          type="button"
          className="md:hidden p-2 text-muted"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div className={cn('md:hidden border-t border-border/60', open ? 'block' : 'hidden')}>
        <div className="section-container flex flex-col gap-4 py-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-muted"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <Button href="/dashboard" className="w-full">
            Launch Dashboard
          </Button>
        </div>
      </div>
    </header>
  );
}

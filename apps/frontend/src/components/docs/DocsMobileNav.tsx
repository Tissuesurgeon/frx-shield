'use client';

import { useState } from 'react';
import { ChevronDown, List } from 'lucide-react';
import { cn } from '@/lib/utils';
import { docsToc } from './docs-toc';

export function DocsMobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <div className="docs-mobile-nav lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border/60 bg-surface-1/80 px-4 py-3 text-sm font-medium"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-muted">
          <List className="h-4 w-4 text-accent" />
          Table of contents
        </span>
        <ChevronDown className={cn('h-4 w-4 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <nav className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-border/60 bg-surface-1/90 p-2">
          {docsToc.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2 text-sm text-muted hover:bg-white/5 hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}

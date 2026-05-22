'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { docsToc } from './docs-toc';

export function DocsSidebar() {
  const [activeId, setActiveId] = useState(docsToc[0]?.id ?? '');

  useEffect(() => {
    const sections = docsToc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-15% 0px -70% 0px', threshold: [0, 0.1, 0.25] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border/40 px-5 py-5">
        <div className="flex items-center gap-2 text-accent">
          <BookOpen className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-widest">Whitepaper</span>
        </div>
        <p className="mt-1 text-sm font-medium text-foreground">Technical Architecture</p>
        <p className="mt-0.5 text-xs text-muted">Version 2.0</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Documentation table of contents">
        <ul className="space-y-0.5">
          {docsToc.map((item, index) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={cn(
                  'group flex items-start gap-2.5 rounded-md px-3 py-2 text-[13px] leading-snug transition-colors',
                  activeId === item.id
                    ? 'bg-accent/10 text-accent font-medium'
                    : 'text-muted hover:bg-white/5 hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 w-5 shrink-0 font-mono text-[10px]',
                    activeId === item.id ? 'text-accent/80' : 'text-muted/60',
                  )}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-border/40 px-5 py-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs text-muted hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to landing page
        </Link>
      </div>
    </div>
  );
}

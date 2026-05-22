import Link from 'next/link';
import { DocsHeader } from './DocsHeader';
import { DocsSidebar } from './DocsSidebar';
import { DocsMobileNav } from './DocsMobileNav';

export function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="docs-layout min-h-screen">
      <DocsHeader />

      <aside className="docs-sidebar hidden lg:block">
        <DocsSidebar />
      </aside>

      <main className="docs-main">
        <DocsMobileNav />
        <article className="docs-article">{children}</article>
        <footer className="docs-footer">
          <div className="flex flex-col gap-3 border-t border-border/40 pt-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>FRX Shield Whitepaper v2.0</p>
            <div className="flex gap-4">
              <Link href="/" className="hover:text-foreground transition-colors">
                Home
              </Link>
              <Link href="/dashboard" className="hover:text-foreground transition-colors">
                Dashboard
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}

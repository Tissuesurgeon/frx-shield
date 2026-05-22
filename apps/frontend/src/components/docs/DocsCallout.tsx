import { cn } from '@/lib/utils';

export function DocsCallout({
  title,
  children,
  variant = 'info',
  className,
}: {
  title?: string;
  children: React.ReactNode;
  variant?: 'info' | 'accent' | 'warning';
  className?: string;
}) {
  const variants = {
    info: 'docs-callout',
    accent: 'docs-callout docs-callout-accent',
    warning: 'docs-callout docs-callout-warning',
  };

  return (
    <aside className={cn(variants[variant], className)}>
      {title && <p className="docs-callout-title">{title}</p>}
      <div className="docs-callout-body">{children}</div>
    </aside>
  );
}

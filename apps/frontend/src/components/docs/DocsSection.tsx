import { cn } from '@/lib/utils';
import { Hash } from 'lucide-react';

export function DocsSection({
  id,
  eyebrow,
  title,
  children,
  className,
  divider = true,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
  className?: string;
  divider?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn(
        'docs-section scroll-mt-[4.5rem]',
        divider && 'docs-section-divider',
        className,
      )}
    >
      {eyebrow && <p className="docs-eyebrow">{eyebrow}</p>}
      <h2 className="docs-h2 group flex items-center gap-2">
        <a href={`#${id}`} className="docs-anchor" aria-label={`Link to ${title}`}>
          <Hash className="h-4 w-4" />
        </a>
        {title}
      </h2>
      <div className="docs-prose">{children}</div>
    </section>
  );
}

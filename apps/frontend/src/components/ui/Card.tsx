import { cn } from '@/lib/utils';

export function Card({
  children,
  className,
  glow = false,
}: {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div className={cn('glass-panel rounded-2xl p-6', glow && 'glow-border', className)}>
      {children}
    </div>
  );
}

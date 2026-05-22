import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DashboardStatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'danger' | 'warning' | 'success' | 'accent';
}

const toneMap = {
  default: 'text-foreground',
  danger: 'text-danger',
  warning: 'text-warning',
  success: 'text-success',
  accent: 'text-accent',
};

export function DashboardStatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'default',
}: DashboardStatCardProps) {
  return (
    <div className="dashboard-stat rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
          <Icon className={cn('h-4 w-4', toneMap[tone])} />
        </div>
      </div>
      <p className={cn('text-3xl font-semibold tabular-nums tracking-tight', toneMap[tone])}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

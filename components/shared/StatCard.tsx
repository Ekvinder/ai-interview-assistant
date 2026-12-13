import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  accent?: 'primary' | 'info' | 'success' | 'warning';
  className?: string;
}

const ACCENT_CLASSES = {
  primary: 'bg-primary/10 text-primary border-primary/20',
  info: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'primary',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border/80 bg-card/80 p-4 transition-colors hover:border-border',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg border',
            ACCENT_CLASSES[accent]
          )}
        >
          {icon}
        </span>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
          {value}
        </span>
        {hint && (
          <span className="text-[11px] text-muted-foreground truncate">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}

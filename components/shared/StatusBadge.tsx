import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, { label?: string; classes: string; dot?: string }> = {
  active: {
    classes: 'border-sky-500/25 bg-sky-500/10 text-sky-400',
    dot: 'bg-sky-400 animate-pulse',
  },
  connected: {
    classes: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400',
    dot: 'bg-emerald-400',
  },
  completed: {
    classes: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400',
    dot: 'bg-emerald-400',
  },
  approved: {
    classes: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400',
    dot: 'bg-emerald-400',
  },
  ended: {
    classes: 'border-border bg-muted/60 text-muted-foreground',
    dot: 'bg-muted-foreground/60',
  },
  cancelled: {
    classes: 'border-border bg-muted/60 text-muted-foreground',
    dot: 'bg-muted-foreground/60',
  },
  scheduled: {
    classes: 'border-primary/25 bg-primary/10 text-primary',
    dot: 'bg-primary',
  },
  waiting: {
    classes: 'border-amber-500/25 bg-amber-500/10 text-amber-400',
    dot: 'bg-amber-400',
  },
  pending: {
    classes: 'border-amber-500/25 bg-amber-500/10 text-amber-400',
    dot: 'bg-amber-400 animate-pulse',
  },
  reconnecting: {
    classes: 'border-amber-500/25 bg-amber-500/10 text-amber-400',
    dot: 'bg-amber-400 animate-pulse',
  },
  denied: {
    classes: 'border-destructive/25 bg-destructive/10 text-destructive',
    dot: 'bg-destructive',
  },
  disconnected: {
    classes: 'border-destructive/25 bg-destructive/10 text-destructive',
    dot: 'bg-destructive',
  },
  error: {
    classes: 'border-destructive/25 bg-destructive/10 text-destructive',
    dot: 'bg-destructive',
  },
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  label,
  showDot = true,
  className,
}: StatusBadgeProps) {
  const key = status.toLowerCase();
  const config = STATUS_STYLES[key] ?? {
    classes: 'border-border bg-muted/60 text-muted-foreground',
    dot: 'bg-muted-foreground',
  };

  return (
    <Badge
      variant="outline"
      className={cn(
        'capitalize font-medium px-2.5 py-0.5 text-[11px] tracking-wide gap-1.5',
        config.classes,
        className
      )}
    >
      {showDot && config.dot && (
        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', config.dot)} />
      )}
      {label ?? config.label ?? status}
    </Badge>
  );
}

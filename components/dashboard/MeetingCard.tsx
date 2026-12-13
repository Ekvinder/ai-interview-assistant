import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Calendar, Clock, Users, User, Hash } from 'lucide-react';
import React from 'react';

interface MeetingCardProps {
  title: string;
  meetingId?: string;
  date: string;
  time: string;
  status: string;
  host: string;
  participantCount: number;
  actions?: React.ReactNode;
}

export function statusBadgeClass(status: string) {
  switch (status) {
    case 'completed':
    case 'ended':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'active':
      return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
    case 'cancelled':
      return 'bg-muted text-muted-foreground';
    default:
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  }
}

export function MeetingCard({
  title,
  meetingId,
  date,
  time,
  status,
  host,
  participantCount,
  actions,
}: MeetingCardProps) {
  return (
    <Card className="flex flex-col h-full border-border/80 bg-card/70 transition-all hover:border-border hover:bg-card py-4 gap-3">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-0 px-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-sm font-semibold line-clamp-1 text-foreground" title={title}>
            {title}
          </CardTitle>
          {meetingId && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Hash className="h-3 w-3" />
              {meetingId}
            </span>
          )}
        </div>
        <StatusBadge status={status} />
      </CardHeader>

      <CardContent className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2 px-4 pt-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
          <span className="truncate">{date}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
          <span className="truncate">{time}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
          <span className="truncate">{host}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
          <span>
            {participantCount} participant{participantCount !== 1 ? 's' : ''}
          </span>
        </div>
      </CardContent>

      {actions && (
        <CardFooter className="border-t border-border/60 bg-transparent px-4 pt-3 pb-0 gap-2 flex-wrap">
          {actions}
        </CardFooter>
      )}
    </Card>
  );
}

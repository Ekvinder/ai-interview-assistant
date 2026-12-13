'use client';

import { forwardRef, useImperativeHandle, useEffect } from 'react';
import { MeetingCard } from './MeetingCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { History, Eye, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMeetings } from '@/hooks/useMeetings';
import Link from 'next/link';
import { toast } from 'sonner';

interface RecentMeetingItem {
  _id: { toString(): string } | string;
  title: string;
  meetingId: string;
  status: string;
  createdAt: string | Date;
  host?: { name?: string; email?: string } | string;
  participants?: unknown[];
}

export interface RecentMeetingsRef {
  refresh: () => void;
}

export const RecentMeetings = forwardRef<RecentMeetingsRef>(function RecentMeetings(_, ref) {
  const { data, loading, error, refresh, page, setPage } = useMeetings({ type: 'history', limit: 4 });

  useImperativeHandle(ref, () => ({ refresh }));

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-destructive">
        <AlertCircle className="h-6 w-6 mb-2" />
        <p className="text-xs">{error}</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={refresh}>
          Retry
        </Button>
      </div>
    );
  }

  const meetings = (data?.meetings || []) as unknown as RecentMeetingItem[];

  if (meetings.length === 0) {
    return (
      <EmptyState
        icon={<History className="h-5 w-5" />}
        title="No recent meetings"
        description="Ended meetings and their transcripts will appear here once sessions conclude."
      />
    );
  }

  return (
    <div className="space-y-3">
      {meetings.map((meeting) => {
        const meetingDbId = String(meeting._id);
        const hostObj = typeof meeting.host === 'object' && meeting.host !== null ? meeting.host : null;
        const created = new Date(meeting.createdAt);

        return (
          <MeetingCard
            key={meetingDbId}
            title={meeting.title}
            meetingId={meeting.meetingId}
            date={created.toLocaleDateString()}
            time={created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            status={meeting.status}
            host={hostObj?.name || hostObj?.email || 'Host'}
            participantCount={meeting.participants?.length || 0}
            actions={
              <Link href={`/meeting/${meeting.meetingId}`}>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  View Details
                </Button>
              </Link>
            }
          />
        );
      })}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="gap-1"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </Button>
          <span>
            Page {page} of {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            className="gap-1"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
});

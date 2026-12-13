'use client';

import { MeetingCard } from './MeetingCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Copy, Play, Square, CalendarPlus, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMeetings } from '@/hooks/useMeetings';
import { meetingClientService } from '@/services/client/meeting.service';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useImperativeHandle, forwardRef } from 'react';
import { toast } from 'sonner';

interface PopulatedMeetingHost {
  _id?: { toString(): string } | string;
  name?: string;
  email?: string;
}

interface UpcomingMeetingItem {
  _id: { toString(): string } | string;
  title: string;
  meetingId: string;
  status: string;
  scheduledFor?: string | Date;
  createdAt: string | Date;
  host?: PopulatedMeetingHost | string;
  participants?: unknown[];
}

interface UpcomingMeetingsProps {
  currentUserId: string;
}

export interface UpcomingMeetingsRef {
  refresh: () => void;
}

export const UpcomingMeetings = forwardRef<UpcomingMeetingsRef, UpcomingMeetingsProps>(
  function UpcomingMeetings({ currentUserId }, ref) {
    const { data, loading, error, refresh, page, setPage } = useMeetings({ type: 'upcoming', limit: 4 });
    const router = useRouter();
    const [loadingAction, setLoadingAction] = useState<string | null>(null);

    useImperativeHandle(ref, () => ({ refresh }));

    useEffect(() => {
      if (error) {
        toast.error(error);
      }
    }, [error]);

    const handleCopyLink = (meetingId: string) => {
      const link = `${window.location.origin}/meeting/${meetingId}`;
      navigator.clipboard
        .writeText(link)
        .then(() => {
          toast.success('Meeting link copied to clipboard!');
        })
        .catch(() => {
          toast.error('Failed to copy link');
        });
    };

    const handleJoin = async (meetingId: string) => {
      try {
        setLoadingAction(`join-${meetingId}`);
        await meetingClientService.joinMeeting(meetingId);
        router.push(`/meeting/${meetingId}`);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Failed to join meeting');
      } finally {
        setLoadingAction(null);
      }
    };

    const handleEnd = async (id: string) => {
      toast('Cancel this meeting for everyone?', {
        action: {
          label: 'Cancel Meeting',
          onClick: async () => {
            try {
              setLoadingAction(`end-${id}`);
              await meetingClientService.endMeeting(id);
              toast.success('Meeting canceled');
              refresh();
            } catch (err: unknown) {
              toast.error(err instanceof Error ? err.message : 'Failed to cancel meeting');
            } finally {
              setLoadingAction(null);
            }
          },
        },
        cancel: {
          label: 'Close',
          onClick: () => {},
        },
      });
    };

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

    const meetings = (data?.meetings || []) as unknown as UpcomingMeetingItem[];

    if (meetings.length === 0) {
      return (
        <EmptyState
          icon={<CalendarPlus className="h-5 w-5" />}
          title="No upcoming meetings"
          description="Start an instant meeting or schedule one for later to collaborate with your team."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => document.getElementById('create-meeting-trigger')?.click()}
            >
              Create your first meeting
            </Button>
          }
        />
      );
    }

    return (
      <div className="space-y-3">
        {meetings.map((meeting) => {
          const meetingDbId = String(meeting._id);
          const hostObj = typeof meeting.host === 'object' && meeting.host !== null ? meeting.host : null;
          const hostId = hostObj?._id ? String(hostObj._id) : typeof meeting.host === 'string' ? meeting.host : '';
          const isHost = hostId === currentUserId;
          const isLoadingJoin = loadingAction === `join-${meeting.meetingId}`;
          const isLoadingEnd = loadingAction === `end-${meetingDbId}`;
          const displayDate = new Date(meeting.scheduledFor || meeting.createdAt);

          return (
            <MeetingCard
              key={meetingDbId}
              title={meeting.title}
              meetingId={meeting.meetingId}
              date={displayDate.toLocaleDateString()}
              time={displayDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              status={meeting.status}
              host={hostObj?.name || hostObj?.email || 'Host'}
              participantCount={meeting.participants?.length || 0}
              actions={
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(meeting.meetingId)}
                    className="gap-1.5"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleJoin(meeting.meetingId)}
                    disabled={isLoadingJoin}
                    className="gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {isLoadingJoin ? 'Joining…' : 'Join'}
                  </Button>
                  {isHost && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleEnd(meetingDbId)}
                      disabled={isLoadingEnd}
                      className="gap-1.5 ml-auto"
                    >
                      <Square className="h-3.5 w-3.5" />
                      {isLoadingEnd ? 'Canceling…' : 'Cancel'}
                    </Button>
                  )}
                </>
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
  }
);

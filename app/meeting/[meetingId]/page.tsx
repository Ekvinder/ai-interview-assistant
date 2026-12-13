import { getCurrentUser } from '@/lib/auth';
import { MeetingService } from '@/services/meeting.service';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';
import type { IMeeting } from '@/types';
import MeetingRoom from './MeetingRoom';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { MeetingEndedView } from './components/MeetingEndedView';

export const dynamic = 'force-dynamic';

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  const user = await getCurrentUser();
  const { meetingId } = await params;

  let userName = '';
  let userEmail = '';

  if (user) {
    await connectToDatabase();
    const dbUser = await User.findById(user.userId).select('name email').lean();
    userName =
      (dbUser as { name?: string; email: string } | null)?.name ||
      (dbUser as { name?: string; email: string } | null)?.email ||
      user.email;
    userEmail = user.email;
  }

  let meeting: IMeeting | null = null;
  try {
    meeting = await MeetingService.getMeetingByMeetingId(meetingId);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    const isDatabaseIssue = /mongo|mongodb|server selection|timed out|ECONN|econn/i.test(message);

    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card/85 p-8 shadow-xl">
          <div className="mx-auto mb-5 flex justify-center">
            <BrandLogo size="sm" />
          </div>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">
            {isDatabaseIssue ? 'Unable to load meeting' : 'Meeting Not Found'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {isDatabaseIssue ? (
              'The meeting service is temporarily unavailable. Please try again in a moment.'
            ) : (
              <>
                The meeting ID{' '}
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-foreground">
                  {meetingId}
                </span>{' '}
                does not exist or has been removed.
              </>
            )}
          </p>
          <Link href="/dashboard" className="mt-6 inline-block">
            <Button variant="outline" size="sm">
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card/85 p-8 shadow-xl">
          <div className="mx-auto mb-5 flex justify-center">
            <BrandLogo size="sm" />
          </div>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">Meeting Not Found</h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            The meeting ID{' '}
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-foreground">
              {meetingId}
            </span>{' '}
            does not exist or has been removed.
          </p>
          <Link href="/dashboard" className="mt-6 inline-block">
            <Button variant="outline" size="sm">
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (meeting.status === 'ended') {
    return <MeetingEndedView meetingId={meeting.meetingId} />;
  }

  const hostUserId = meeting.host._id?.toString() || meeting.host.toString();
  return (
    <MeetingRoom
      meeting={{
        title: meeting.title,
        meetingId: meeting.meetingId,
        status: meeting.status,
        _id: meeting._id.toString(),
      }}
      userId={user?.userId || ''}
      userName={userName}
      userEmail={userEmail}
      hostUserId={hostUserId}
    />
  );
}

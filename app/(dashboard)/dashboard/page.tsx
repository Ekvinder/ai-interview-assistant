import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Types } from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';
import { Meeting } from '@/models/Meeting';
import { Interview } from '@/models/Interview';
import { DashboardMeetings } from '@/components/dashboard/DashboardMeetings';
import { PageHeader } from '@/components/shared/PageHeader';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  let displayName = user.email.split('@')[0];
  let stats = {
    totalMeetings: 0,
    upcomingCount: 0,
    endedCount: 0,
    totalInterviews: 0,
  };

  try {
    await connectToDatabase();
    const userObjectId = new Types.ObjectId(user.userId);
    const membershipQuery = {
      $or: [{ host: userObjectId }, { 'participants.user': userObjectId }],
    };

    const [dbUser, totalMeetings, upcomingCount, endedCount, totalInterviews] =
      await Promise.all([
        User.findById(user.userId).select('name').lean<{ name?: string } | null>(),
        Meeting.countDocuments(membershipQuery),
        Meeting.countDocuments({
          ...membershipQuery,
          status: { $in: ['scheduled', 'active'] },
        }),
        Meeting.countDocuments({
          ...membershipQuery,
          status: 'ended',
        }),
        Interview.countDocuments({ userId: userObjectId }),
      ]);

    if (dbUser?.name?.trim()) {
      displayName = dbUser.name.trim();
    }

    stats = {
      totalMeetings,
      upcomingCount,
      endedCount,
      totalInterviews,
    };
  } catch (err) {
    console.error('[DashboardPage] Failed to fetch stats:', err);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title={`Welcome back, ${displayName}`}
        description="Manage upcoming video rooms, join active sessions, or launch an AI interview practice."
      />

      <DashboardMeetings currentUserId={user.userId} stats={stats} />
    </div>
  );
}

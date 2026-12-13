import { redirect } from 'next/navigation';
import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';
import { Meeting } from '@/models/Meeting';
import { Interview } from '@/models/Interview';
import { ProfileClient } from './ProfileClient';

export default async function ProfilePage() {
  const session = await getCurrentUser();
  if (!session) {
    redirect('/login?callbackUrl=/dashboard/profile');
  }

  await connectToDatabase();
  const userObjectId = new Types.ObjectId(session.userId);

  const [dbUser, meetingsCount, interviewsCount] = await Promise.all([
    User.findById(session.userId)
      .select('name email role createdAt')
      .lean<{ name?: string; email: string; role: string; createdAt?: Date } | null>(),
    Meeting.countDocuments({
      $or: [{ host: userObjectId }, { 'participants.user': userObjectId }],
    }),
    Interview.countDocuments({ userId: userObjectId }),
  ]);

  return (
    <ProfileClient
      user={{
        id: session.userId,
        name: dbUser?.name ?? '',
        email: dbUser?.email ?? session.email,
        role: dbUser?.role ?? session.role,
        createdAt: dbUser?.createdAt ? new Date(dbUser.createdAt).toISOString() : '',
      }}
      stats={{
        meetingsCount,
        interviewsCount,
      }}
    />
  );
}

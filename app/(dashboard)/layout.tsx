import { ReactNode } from 'react';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { Navbar } from '@/components/dashboard/Navbar';
import { getCurrentUser } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const sessionUser = await getCurrentUser();
  let userInfo: { name?: string | null; email?: string | null } | null = null;

  if (sessionUser) {
    try {
      await connectToDatabase();
      const dbUser = await User.findById(sessionUser.userId).select('name email').lean<{ name?: string; email: string } | null>();
      userInfo = {
        name: dbUser?.name ?? null,
        email: dbUser?.email ?? sessionUser.email,
      };
    } catch {
      userInfo = { email: sessionUser.email };
    }
  }

  return (
    <div className="relative flex min-h-screen bg-background text-foreground">
      <aside className="hidden md:fixed md:inset-y-0 md:z-40 md:flex md:w-64 md:flex-col">
        <Sidebar user={userInfo} />
      </aside>
      <div className="flex flex-1 flex-col md:pl-64 min-w-0">
        <Navbar user={userInfo} />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

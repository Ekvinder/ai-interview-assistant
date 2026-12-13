import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MeetingHistoryTable } from '@/components/dashboard/MeetingHistoryTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { ArrowLeft } from 'lucide-react';

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?callbackUrl=/history');
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Meeting History"
        description="Browse completed meetings, review participant counts, and inspect post-session transcripts."
        actions={
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Overview
            </Button>
          </Link>
        }
      />

      <Card className="border-border/80 bg-card/60 py-0 overflow-hidden">
        <CardContent className="p-0">
          <MeetingHistoryTable />
        </CardContent>
      </Card>
    </div>
  );
}

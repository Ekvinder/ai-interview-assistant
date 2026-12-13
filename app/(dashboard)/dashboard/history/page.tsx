import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { InterviewService } from '@/services/interview.service';
import { HistoryTable } from './HistoryTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const interviews = await InterviewService.listInterviews(user.userId);
  const serialised = JSON.parse(JSON.stringify(interviews));

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="AI Interview History"
        description="Review your past AI interview sessions and inspect session summaries."
        actions={
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Overview
            </Button>
          </Link>
        }
      />

      <HistoryTable interviews={serialised} />
    </div>
  );
}

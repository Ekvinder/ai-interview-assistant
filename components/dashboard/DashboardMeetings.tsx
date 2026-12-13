'use client';

import { useRef, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Video, CalendarClock, LogIn, Bot, ArrowRight, History, Calendar, CheckCircle2 } from 'lucide-react';
import { CreateMeetingDialog } from './CreateMeetingDialog';
import { JoinMeetingDialog } from './JoinMeetingDialog';
import { UpcomingMeetings, UpcomingMeetingsRef } from './UpcomingMeetings';
import { RecentMeetings, RecentMeetingsRef } from './RecentMeetings';
import { StatCard } from '@/components/shared/StatCard';

interface DashboardMeetingsProps {
  currentUserId: string;
  stats: {
    totalMeetings: number;
    upcomingCount: number;
    endedCount: number;
    totalInterviews: number;
  };
}

export function DashboardMeetings({ currentUserId, stats }: DashboardMeetingsProps) {
  const upcomingRef = useRef<UpcomingMeetingsRef>(null);
  const recentRef = useRef<RecentMeetingsRef>(null);

  const handleMeetingCreated = useCallback(() => {
    upcomingRef.current?.refresh();
    recentRef.current?.refresh();
  }, []);

  return (
    <div className="space-y-6">
      {/* Real Meeting Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Meetings"
          value={stats.totalMeetings}
          hint="Hosted or joined"
          icon={<Video className="h-4 w-4" />}
          accent="primary"
        />
        <StatCard
          label="Upcoming & Active"
          value={stats.upcomingCount}
          hint="Ready to join"
          icon={<Calendar className="h-4 w-4" />}
          accent="info"
        />
        <StatCard
          label="Completed Meetings"
          value={stats.endedCount}
          hint="Saved in history"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="success"
        />
        <StatCard
          label="AI Interviews"
          value={stats.totalInterviews}
          hint="Practice sessions"
          icon={<Bot className="h-4 w-4" />}
          accent="warning"
        />
      </div>

      {/* Quick Actions */}
      <Card className="border-border/80 bg-card/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
          <CardDescription>
            Launch a room instantly, schedule ahead, join by code, or practice with AI.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <CreateMeetingDialog
            onSuccess={handleMeetingCreated}
            defaultMeetingType="instant"
            trigger={
              <Button
                id="create-meeting-trigger"
                className="h-auto w-full justify-start gap-3 rounded-xl px-4 py-3.5 text-left shadow-sm shadow-primary/20"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Video className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">Start Instant</span>
                  <span className="block text-[11px] text-primary-foreground/80 font-normal">
                    Create room now
                  </span>
                </span>
              </Button>
            }
          />

          <CreateMeetingDialog
            onSuccess={handleMeetingCreated}
            defaultMeetingType="scheduled"
            trigger={
              <Button
                variant="outline"
                className="h-auto w-full justify-start gap-3 rounded-xl bg-background/60 px-4 py-3.5 text-left hover:bg-muted/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-sky-500/10 text-sky-400">
                  <CalendarClock className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">Schedule</span>
                  <span className="block text-[11px] text-muted-foreground font-normal">
                    Pick date &amp; time
                  </span>
                </span>
              </Button>
            }
          />

          <JoinMeetingDialog
            trigger={
              <Button
                variant="outline"
                className="h-auto w-full justify-start gap-3 rounded-xl bg-background/60 px-4 py-3.5 text-left hover:bg-muted/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-emerald-500/10 text-emerald-400">
                  <LogIn className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">Join Meeting</span>
                  <span className="block text-[11px] text-muted-foreground font-normal">
                    Enter ID or URL
                  </span>
                </span>
              </Button>
            }
          />

          <Link href="/dashboard/interview/new" className="block">
            <Button
              variant="outline"
              className="h-auto w-full justify-between gap-3 rounded-xl bg-background/60 px-4 py-3.5 text-left hover:bg-muted/60"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-primary/10 text-primary">
                  <Bot className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">AI Interview</span>
                  <span className="block text-[11px] text-muted-foreground font-normal">
                    Practice session
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Meetings Grid */}
      <div className="grid gap-6 grid-cols-1 xl:grid-cols-2">
        <Card className="flex flex-col border-border/80 bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
            <div>
              <CardTitle className="text-base font-semibold">Upcoming &amp; Active Meetings</CardTitle>
              <CardDescription className="text-xs">
                Meetings ready to launch or scheduled ahead.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex-1 pt-4">
            <UpcomingMeetings ref={upcomingRef} currentUserId={currentUserId} />
          </CardContent>
        </Card>

        <Card className="flex flex-col border-border/80 bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
            <div>
              <CardTitle className="text-base font-semibold">Recent Meetings</CardTitle>
              <CardDescription className="text-xs">
                Concluded rooms and saved session details.
              </CardDescription>
            </div>
            <Link href="/history">
              <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                <History className="h-3.5 w-3.5" />
                All History
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="flex-1 pt-4">
            <RecentMeetings ref={recentRef} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

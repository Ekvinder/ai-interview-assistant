'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ArrowLeft, FileText, CheckCircle2, Hash } from 'lucide-react';
import { MeetingTranscript } from './MeetingTranscript';

interface MeetingEndedViewProps {
  meetingId: string;
}

export function MeetingEndedView({ meetingId }: MeetingEndedViewProps) {
  const [showTranscript, setShowTranscript] = useState(false);

  if (showTranscript) {
    return (
      <div className="flex flex-1 flex-col overflow-y-auto bg-background p-4 sm:p-8">
        <div className="mx-auto mb-5 flex w-full max-w-4xl items-center justify-between gap-4">
          <Button variant="ghost" size="sm" onClick={() => setShowTranscript(false)} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              Return to Dashboard
            </Button>
          </Link>
        </div>
        <MeetingTranscript meetingId={meetingId} />
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-background p-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_30%,rgba(124,92,255,0.14),transparent_70%)]"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card/80 p-8 shadow-xl">
        <div className="mx-auto mb-5 flex justify-center">
          <BrandLogo size="md" />
        </div>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="flex items-center justify-center gap-2 mb-2">
          <StatusBadge status="ended" />
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
            <Hash className="h-3 w-3" />
            {meetingId}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          This meeting has ended
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The session is closed and no longer accepting participants. You can review the saved transcript or return to your dashboard.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button onClick={() => setShowTranscript(true)} className="gap-2">
            <FileText className="h-4 w-4" />
            View Transcript
          </Button>
          <Link href="/dashboard">
            <Button variant="outline" className="w-full sm:w-auto">
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { AlertCircle, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TranscriptEntry {
  speakerId?: string;
  speaker?: string;
  speakerName?: string;
  message: string;
  timestamp: number;
}

interface MeetingTranscriptProps {
  meetingId: string;
}

export function MeetingTranscript({ meetingId }: MeetingTranscriptProps) {
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTranscripts = async () => {
      try {
        const res = await fetch(`/api/meetings/${meetingId}/transcript`);
        const json = await res.json();

        if (!json.success) {
          throw new Error(json.message || 'Failed to fetch transcript');
        }

        setTranscripts(json.data || []);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'An error occurred while loading transcripts'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTranscripts();
  }, [meetingId]);

  if (loading) {
    return (
      <Card className="mx-auto flex h-[600px] w-full max-w-4xl flex-col border-border bg-card/70">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="text-base">Meeting Transcript</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 space-y-4 overflow-y-auto pt-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="mx-auto flex w-full max-w-4xl flex-col items-center border-destructive/30 bg-card/80 p-8 text-center">
        <AlertCircle className="mb-3 h-10 w-10 text-destructive" />
        <h3 className="text-lg font-semibold text-foreground">
          Transcription Unavailable
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Retry
        </Button>
      </Card>
    );
  }

  if (transcripts.length === 0) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No transcript found"
          description="There are no saved transcript entries for this meeting."
        />
      </div>
    );
  }

  return (
    <Card className="mx-auto flex h-[72vh] w-full max-w-4xl flex-col border-border bg-card/70 shadow-lg py-0 overflow-hidden">
      <CardHeader className="border-b border-border/70 bg-muted/30 px-6 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <FileText className="h-4 w-4 text-primary" />
          Meeting Transcript
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 space-y-4 overflow-y-auto bg-background/40 p-6">
        {transcripts.map((entry, index) => {
          const speakerKey = entry.speakerId ?? entry.speaker ?? 'unknown';
          const prevSpeakerKey =
            index > 0
              ? transcripts[index - 1].speakerId ?? transcripts[index - 1].speaker ?? 'unknown'
              : null;
          const isConsecutive = index > 0 && prevSpeakerKey === speakerKey;
          const date = new Date(entry.timestamp);
          const timeString = date.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });

          return (
            <div
              key={`${speakerKey}-${entry.timestamp}-${index}`}
              className={`flex flex-col ${isConsecutive ? 'mt-1.5' : 'mt-5 first:mt-0'}`}
            >
              {!isConsecutive && (
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    {entry.speakerName || speakerKey}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {timeString}
                  </span>
                </div>
              )}
              <p className="text-sm leading-relaxed text-foreground/90">
                {entry.message}
              </p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

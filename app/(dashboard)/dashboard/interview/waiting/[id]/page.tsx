'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PageHeader } from '@/components/shared/PageHeader';
import {
  Camera,
  Mic,
  Volume2,
  Wifi,
  Bot,
  VideoOff,
  Loader2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { getInterview, updateInterview, getLiveKitToken, type Interview } from '@/lib/api';

export const LIVEKIT_TOKEN_KEY = 'livekit_session_token';

export default function WaitingRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinStep, setJoinStep] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getInterview(id);
        if (!cancelled) setInterview(data);
      } catch (err: unknown) {
        if (!cancelled) {
          const eObj = err instanceof Error ? err : new Error('Failed to load interview details.');
          setLoadError(eObj.message);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleJoin = async () => {
    if (!interview) return;
    setJoinError(null);
    setJoining(true);

    try {
      setJoinStep('Activating interview…');
      await updateInterview(id, {
        status: 'active',
        startedAt: new Date().toISOString(),
      });

      setJoinStep('Joining room…');
      const { token, url } = await getLiveKitToken(interview.roomName, id);

      sessionStorage.setItem(LIVEKIT_TOKEN_KEY, JSON.stringify({ token, url, interviewId: id }));
      router.push(`/dashboard/interview/${id}`);
    } catch (err: unknown) {
      const eObj = err instanceof Error ? err : new Error('Failed to join. Please try again.');
      setJoinError(eObj.message);
      setJoining(false);
      setJoinStep(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Interview Waiting Room"
        description="Review your session configuration before connecting to the AI interviewer."
        badge={
          interview ? (
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="capitalize">{interview.role}</Badge>
              <Badge variant="outline" className="capitalize">{interview.interviewType}</Badge>
              <Badge variant="outline" className="capitalize">{interview.difficulty}</Badge>
              <Badge variant="outline">{interview.duration} min</Badge>
            </div>
          ) : undefined
        }
      />

      {loadError && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Audio-first preview stage */}
        <div className="lg:col-span-7">
          <Card className="flex aspect-video flex-col items-center justify-center border-border/80 bg-[#0B0E16] p-6 text-center shadow-xl">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
              <Bot className="h-8 w-8" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              Audio-First AI Interview Room
            </h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
              Video is disabled for AI interview sessions. Your microphone connects over LiveKit while Gemini Live conducts the interview in the live transcript pane.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-[11px] text-muted-foreground">
              <VideoOff className="h-3.5 w-3.5" />
              Camera disabled by session mode
            </div>
          </Card>
        </div>

        {/* Status panel + actions */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="border-border/80 bg-card/70 py-0 overflow-hidden">
            <CardHeader className="border-b border-border/60 px-5 py-3.5">
              <CardTitle className="text-sm font-semibold">Session Readiness</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 p-5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Camera className="h-3.5 w-3.5" />
                  Camera
                </span>
                <StatusBadge status="ended" label="Disabled" showDot={false} />
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Mic className="h-3.5 w-3.5" />
                  Microphone
                </span>
                <StatusBadge status="approved" label="Enabled on join" />
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Volume2 className="h-3.5 w-3.5" />
                  Audio Renderer
                </span>
                <StatusBadge status="approved" label="Ready" />
              </div>

              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Wifi className="h-3.5 w-3.5" />
                  LiveKit Token
                </span>
                <StatusBadge status="scheduled" label="Issued on join" showDot={false} />
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Bot className="h-3.5 w-3.5" />
                  Gemini Live AI
                </span>
                {interview ? (
                  <StatusBadge status="active" label="Ready" />
                ) : (
                  <StatusBadge status="pending" label="Loading…" />
                )}
              </div>
            </CardContent>
          </Card>

          {joinError && (
            <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{joinError}</span>
            </div>
          )}

          {joining && joinStep && (
            <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              {joinStep}
            </p>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => router.push('/dashboard')}
              disabled={joining}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 gap-1.5"
              onClick={handleJoin}
              disabled={!interview || joining}
            >
              {joining ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Joining…
                </>
              ) : (
                <>
                  Join Interview
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

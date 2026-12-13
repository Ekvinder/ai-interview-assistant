'use client';

import '@livekit/components-styles';
import { use, useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useRoomInfo,
  useTrackToggle,
} from '@livekit/components-react';
import { ConnectionState, Track } from 'livekit-client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/shared/StatusBadge';
import {
  Mic,
  MicOff,
  PhoneOff,
  WifiOff,
  Clock,
  Bot,
  User,
  MessageSquare,
  Loader2,
  Users,
  AlertCircle,
  RefreshCw,
  Send,
} from 'lucide-react';
import { getInterview, updateInterview, type Interview } from '@/lib/api';
import type { GeminiSessionStatus, GeminiMessage } from '@/lib/gemini/session-store';

const LIVEKIT_TOKEN_KEY = 'livekit_session_token';

interface StoredSession {
  token: string;
  url: string;
  interviewId: string;
}

function liveKitLabel(state: ConnectionState): string {
  switch (state) {
    case ConnectionState.Connecting: return 'Connecting';
    case ConnectionState.Connected: return 'Connected';
    case ConnectionState.Reconnecting: return 'Reconnecting';
    case ConnectionState.Disconnected: return 'Disconnected';
    default: return 'Unknown';
  }
}

function liveKitStatusKey(state: ConnectionState): string {
  switch (state) {
    case ConnectionState.Connected: return 'connected';
    case ConnectionState.Reconnecting: return 'reconnecting';
    case ConnectionState.Disconnected: return 'disconnected';
    default: return 'pending';
  }
}

function geminiLabel(status: GeminiSessionStatus): string {
  switch (status) {
    case 'connecting': return 'Connecting…';
    case 'connected': return 'Connected';
    case 'listening': return 'Listening';
    case 'thinking': return 'Thinking…';
    case 'speaking': return 'Speaking…';
    case 'disconnected': return 'Disconnected';
    case 'error': return 'AI Unavailable';
  }
}

function geminiStatusKey(status: GeminiSessionStatus): string {
  switch (status) {
    case 'connected':
    case 'listening':
      return 'active';
    case 'speaking':
      return 'connected';
    case 'thinking':
    case 'connecting':
      return 'pending';
    case 'error':
    case 'disconnected':
      return 'error';
  }
}

export default function InterviewRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const completionFiredRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getInterview(id)
      .then((d) => { if (!cancelled) setInterview(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = sessionStorage.getItem(LIVEKIT_TOKEN_KEY);
        if (!raw) {
          setSessionError('No session found. Please join from the waiting room.');
          return;
        }
        const parsed: StoredSession = JSON.parse(raw);
        if (parsed.interviewId !== id) {
          setSessionError('Session mismatch. Please rejoin.');
          return;
        }
        setSession(parsed);
      } catch {
        setSessionError('Failed to read session. Please rejoin from the waiting room.');
      }
    });
    return () => { cancelled = true; };
  }, [id]);

  const completeInterview = useCallback(
    (options?: { keepalive?: boolean }) => {
      if (completionFiredRef.current) return;
      completionFiredRef.current = true;

      sessionStorage.removeItem(LIVEKIT_TOKEN_KEY);

      fetch(`/api/gemini/session/${id}`, {
        method: 'DELETE',
        keepalive: true,
      }).catch(() => {});

      const endedAt = new Date().toISOString();
      const body = JSON.stringify({ status: 'completed', endedAt });

      if (options?.keepalive) {
        fetch(`/api/interviews/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body,
          keepalive: true,
        }).catch(() => {});
      } else {
        updateInterview(id, { status: 'completed', endedAt }).catch(() => {});
        router.push(`/dashboard/interview/result/${id}`);
      }
    },
    [id, router],
  );

  useEffect(() => {
    const h = () => completeInterview({ keepalive: true });
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [completeInterview]);

  if (sessionError) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
          <WifiOff className="h-6 w-6" />
        </div>
        <p className="max-w-sm text-sm text-destructive">{sessionError}</p>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <span className="text-sm">Preparing room…</span>
      </div>
    );
  }

  return (
    <LiveKitRoom
      token={session.token}
      serverUrl={session.url}
      connect={true}
      audio={true}
      video={false}
      onDisconnected={() => completeInterview()}
      onError={(err) => console.error('[LiveKit]', err)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 4rem)',
        overflow: 'hidden',
        background: 'var(--background)',
      }}
    >
      <RoomAudioRenderer />
      <RoomContent
        interviewId={id}
        interview={interview}
        onEnd={() => completeInterview()}
      />
    </LiveKitRoom>
  );
}

function RoomContent({
  interviewId,
  interview,
  onEnd,
}: {
  interviewId: string;
  interview: Interview | null;
  onEnd: () => void;
}) {
  const connState = useConnectionState();
  const participants = useParticipants();
  const { name: roomName } = useRoomInfo();
  const { localParticipant } = useLocalParticipant();
  const { toggle: toggleMic, enabled: micEnabled } = useTrackToggle({
    source: Track.Source.Microphone,
  });

  const [geminiStatus, setGeminiStatus] = useState<GeminiSessionStatus>('connecting');
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<GeminiMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const geminiStartedRef = useRef(false);
  const evtSourceRef = useRef<EventSource | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const openStream = useCallback(() => {
    if (evtSourceRef.current) {
      evtSourceRef.current.close();
      evtSourceRef.current = null;
    }

    const es = new EventSource(`/api/gemini/session/${interviewId}/stream`);
    evtSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);

        switch (payload.type) {
          case 'sync':
            setTranscript(payload.transcript ?? []);
            setGeminiStatus(payload.status ?? 'connecting');
            setGeminiError(null);
            break;

          case 'status':
            setGeminiStatus(payload.status);
            if (payload.status !== 'error') setGeminiError(null);
            break;

          case 'message':
            setTranscript((prev) => {
              const entry: GeminiMessage = {
                speaker: payload.speaker,
                text: payload.text,
                timestamp: payload.timestamp,
              };
              return [...prev, entry];
            });
            break;

          case 'chunk':
            break;

          case 'error':
            setGeminiStatus('error');
            setGeminiError(payload.message ?? 'AI error');
            break;

          case 'close':
            es.close();
            evtSourceRef.current = null;
            break;
        }
      } catch {
        // Ignore malformed event
      }
    };

    es.onerror = () => {
      setGeminiStatus('disconnected');
    };
  }, [interviewId]);

  useEffect(() => {
    if (connState !== ConnectionState.Connected) return;
    if (geminiStartedRef.current) return;
    geminiStartedRef.current = true;

    const start = async () => {
      setGeminiStatus('connecting');
      setGeminiError(null);

      try {
        const res = await fetch(`/api/gemini/session/${interviewId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: interview?.role ?? 'Software Engineer',
            interviewType: interview?.interviewType ?? 'technical',
            difficulty: interview?.difficulty ?? 'medium',
            experience: interview?.experience ?? '1-2 years',
          }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.message ?? 'Failed to start AI session');
        }

        openStream();
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error('AI failed to start');
        console.error('[Gemini Session]', error);
        setGeminiStatus('error');
        setGeminiError(error.message);
      }
    };

    start();
  }, [connState, interviewId, interview, openStream]);

  useEffect(() => {
    return () => {
      evtSourceRef.current?.close();
      evtSourceRef.current = null;
    };
  }, []);

  const handleRetry = useCallback(async () => {
    evtSourceRef.current?.close();
    evtSourceRef.current = null;
    geminiStartedRef.current = false;

    setGeminiStatus('connecting');
    setGeminiError(null);
    setTranscript([]);

    await fetch(`/api/gemini/session/${interviewId}`, { method: 'DELETE' }).catch(() => {});

    geminiStartedRef.current = true;
    try {
      const res = await fetch(`/api/gemini/session/${interviewId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: interview?.role ?? 'Software Engineer',
          interviewType: interview?.interviewType ?? 'technical',
          difficulty: interview?.difficulty ?? 'medium',
          experience: interview?.experience ?? '1-2 years',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message ?? 'Failed to restart AI session');
      openStream();
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error('AI failed to restart');
      setGeminiStatus('error');
      setGeminiError(error.message);
    }
  }, [interviewId, interview, openStream]);

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text || sendingMsg) return;
    setSendingMsg(true);
    setMessageInput('');
    try {
      const res = await fetch(`/api/gemini/session/${interviewId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message ?? 'Failed to send response');
      }
    } catch (err: unknown) {
      setGeminiError(err instanceof Error ? err.message : 'Failed to send response');
    } finally {
      setSendingMsg(false);
    }
  };

  const title = interview
    ? `${interview.role} — ${interview.interviewType}`
    : 'Interview Room';

  const aiAnimated =
    geminiStatus === 'speaking' || geminiStatus === 'thinking' || geminiStatus === 'listening';

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[#06080D]">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#0B0E16]/90 px-4 py-3 sm:px-6 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="truncate text-sm font-semibold capitalize text-foreground sm:text-base">
            {title}
          </h1>
          <StatusBadge status={liveKitStatusKey(connState)} label={liveKitLabel(connState)} />
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <StatusBadge
            status={geminiStatusKey(geminiStatus)}
            label={`AI: ${geminiLabel(geminiStatus)}`}
          />

          {interview && (
            <>
              <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span>{interview.duration} min</span>
              </div>
              <Badge variant="outline" className="capitalize text-[11px]">
                {interview.difficulty}
              </Badge>
            </>
          )}
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            <span>{participants.length}</span>
          </div>
          {roomName && (
            <span className="hidden font-mono text-[11px] text-muted-foreground md:inline truncate max-w-[140px]">
              {roomName}
            </span>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
        {/* Center Stage */}
        <div className="flex flex-1 flex-col justify-between p-4 sm:p-6 min-h-0">
          <div className="relative flex flex-1 flex-col items-center justify-center gap-8 rounded-2xl border border-border/70 bg-gradient-to-br from-[#0F131F] to-[#080B12] p-6">
            <div className="flex flex-col items-center gap-5">
              <div className="relative">
                {aiAnimated && (
                  <div className="absolute inset-0 scale-150 rounded-full bg-primary/20 animate-ping" />
                )}
                <Avatar className="relative z-10 h-28 w-28 border-2 border-primary/40 shadow-2xl sm:h-32 sm:w-32">
                  <AvatarFallback
                    className={
                      geminiStatus === 'error'
                        ? 'bg-destructive/20 text-destructive'
                        : 'bg-primary/15 text-primary'
                    }
                  >
                    {geminiStatus === 'error' ? (
                      <AlertCircle className="h-12 w-12" />
                    ) : (
                      <Bot className="h-12 w-12" />
                    )}
                  </AvatarFallback>
                </Avatar>
              </div>

              {(geminiStatus === 'connecting' || geminiStatus === 'thinking') && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span>{geminiLabel(geminiStatus)}</span>
                </div>
              )}

              {(geminiStatus === 'speaking' ||
                geminiStatus === 'listening' ||
                geminiStatus === 'connected') && (
                <div className="flex h-7 items-center gap-1.5">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="w-1.5 rounded-full bg-primary animate-pulse"
                      style={{
                        height: `${(i + 1) * 20}%`,
                        animationDelay: `${i * 0.15}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {(geminiStatus === 'error' || geminiStatus === 'disconnected') && (
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="max-w-xs text-xs text-destructive">
                    {geminiError ?? 'AI is unavailable'}
                  </p>
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={handleRetry}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry AI
                  </Button>
                </div>
              )}
            </div>

            {/* Candidate badge */}
            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card/80 px-3.5 py-2 backdrop-blur-sm sm:absolute sm:bottom-5 sm:right-5">
              <Avatar className="h-9 w-9 border border-border">
                <AvatarFallback className="bg-muted text-muted-foreground">
                  <User className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <p className="text-xs font-medium text-foreground truncate max-w-[140px]">
                  {localParticipant?.identity ?? 'Candidate'}
                </p>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] ${
                    micEnabled ? 'text-emerald-400' : 'text-muted-foreground'
                  }`}
                >
                  {micEnabled ? <Mic className="h-2.5 w-2.5" /> : <MicOff className="h-2.5 w-2.5" />}
                  {micEnabled ? 'Mic live' : 'Mic muted'}
                </span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-4 flex h-16 shrink-0 items-center justify-center gap-3 rounded-2xl border border-border bg-[#0B0E16]/90 px-4">
            <Button
              variant={micEnabled ? 'secondary' : 'destructive'}
              size="icon"
              className="h-11 w-11 rounded-full"
              onClick={() => toggleMic()}
              title={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
            >
              {micEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </Button>

            <Button
              variant="destructive"
              className="h-11 rounded-full px-5 gap-2 font-medium"
              onClick={onEnd}
              title="End interview"
            >
              <PhoneOff className="h-4 w-4" />
              <span>End Interview</span>
            </Button>
          </div>
        </div>

        {/* Transcript & Response Sidebar */}
        <aside className="flex h-80 w-full shrink-0 flex-col border-t border-border bg-card/60 lg:h-auto lg:w-96 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-[#0B0E16]/80">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <MessageSquare className="h-4 w-4 text-primary" />
              Interview Dialogue
            </h3>
            <StatusBadge status={geminiStatusKey(geminiStatus)} label={geminiLabel(geminiStatus)} />
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {geminiStatus === 'connecting' && transcript.length === 0 && (
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                <span>AI interviewer is connecting…</span>
              </div>
            )}

            {(geminiStatus === 'error' || geminiStatus === 'disconnected') && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <div className="mb-1 flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {geminiStatus === 'disconnected' ? 'AI Disconnected' : 'AI Unavailable'}
                </div>
                <p>{geminiError ?? 'The AI interviewer disconnected.'}</p>
                <Button
                  size="xs"
                  variant="outline"
                  className="mt-2 gap-1"
                  onClick={handleRetry}
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </Button>
              </div>
            )}

            {transcript.map((entry, i) => (
              <div
                key={i}
                className={`flex flex-col gap-1 ${
                  entry.speaker === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <span className="text-[11px] font-medium text-muted-foreground">
                  {entry.speaker === 'ai' ? 'AI Interviewer' : 'You'}
                </span>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    entry.speaker === 'ai'
                      ? 'rounded-tl-sm border border-border/70 bg-muted/70 text-foreground'
                      : 'rounded-tr-sm bg-primary text-primary-foreground'
                  }`}
                >
                  {entry.text}
                </div>
              </div>
            ))}

            {geminiStatus === 'thinking' && (
              <div className="flex flex-col items-start gap-1">
                <span className="text-[11px] font-medium text-muted-foreground">AI Interviewer</span>
                <div className="rounded-2xl rounded-tl-sm border border-border/70 bg-muted/70 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce"
                      style={{ animationDelay: '150ms' }}
                    />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce"
                      style={{ animationDelay: '300ms' }}
                    />
                  </div>
                </div>
              </div>
            )}

            <div ref={transcriptEndRef} />
          </div>

          <form onSubmit={handleSendText} className="border-t border-border p-3 flex items-center gap-2">
            <Input
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Send a text response to Gemini…"
              disabled={sendingMsg || geminiStatus === 'error' || geminiStatus === 'disconnected'}
              className="h-9 bg-background/60 text-xs"
            />
            <Button
              type="submit"
              size="icon"
              disabled={
                sendingMsg ||
                !messageInput.trim() ||
                geminiStatus === 'error' ||
                geminiStatus === 'disconnected'
              }
              aria-label="Send response"
            >
              {sendingMsg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </aside>
      </div>
    </div>
  );
}

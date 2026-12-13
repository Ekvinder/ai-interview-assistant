'use client';

import '@livekit/components-styles';
import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useTrackToggle,
  useTracks,
  useIsSpeaking,
  useParticipantInfo,
  useChat,
  useDataChannel,
  useRoomContext,
} from '@livekit/components-react';
import type { TrackReferenceOrPlaceholder, ReceivedChatMessage } from '@livekit/components-react';
import { ConnectionState, Track, Participant } from 'livekit-client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { roomOptions } from '@/lib/livekit-client-options';
import WhiteboardPanel from './components/WhiteboardPanel';
import HostBreakoutPanel from './components/HostBreakoutPanel';
import {
  Mic, MicOff,
  Video, VideoOff,
  MonitorUp, MonitorOff,
  PhoneOff,
  WifiOff,
  Hash,
  Clock,
  Users,
  Loader2,
  RefreshCw,
  AlertCircle,
  Monitor,
  X,
  Crown,
  MessageSquare,
  Send,
  ShieldAlert,
  Lock,
  UserMinus,
  XCircle,
  PenTool,
  Layers,
  Captions,
  Copy,
  MoreHorizontal,
} from 'lucide-react';
import { getLiveKitToken } from '@/lib/api';
import { meetingClientService } from '@/services/client/meeting.service';
import { toast } from 'sonner';
import ScreenShareView from './components/ScreenShareView';
import { useBreakoutTransition } from '@/hooks/useBreakoutTransition';
import { useWhiteboardSync } from '@/hooks/useWhiteboardSync';
import { normalizeElements, denormalizeElements } from '@/utils/annotationCoordinates';
import TranscriptPanel, { TranscriptEntry } from './components/TranscriptPanel';
import type { ExcalidrawElements } from '@/types/whiteboard';

// ─── Types ────────────────────────────────────────────────────────────────────

interface MeetingInfo {
  title: string;
  meetingId: string;
  status: string;
  _id: string;
}

export const MEETING_TOKEN_KEY = 'meeting_livekit_token';

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function connLabel(state: ConnectionState): string {
  switch (state) {
    case ConnectionState.Connecting: return 'Connecting';
    case ConnectionState.Connected: return 'Connected';
    case ConnectionState.Reconnecting: return 'Reconnecting';
    case ConnectionState.Disconnected: return 'Disconnected';
    default: return 'Unknown';
  }
}

function connStatusKey(state: ConnectionState): string {
  switch (state) {
    case ConnectionState.Connected: return 'connected';
    case ConnectionState.Reconnecting: return 'reconnecting';
    case ConnectionState.Disconnected: return 'disconnected';
    default: return 'pending';
  }
}

function resolveDisplayName(name: string | undefined, identity: string | undefined): string {
  if (name?.trim()) return name.trim();
  if (identity?.trim()) return identity.trim();
  return 'Unknown';
}

function makeInitials(name: string): string {
  return name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

function isMicMuted(micRef: TrackReferenceOrPlaceholder | undefined): boolean {
  if (!micRef) return true;
  if (!('publication' in micRef)) return true;
  if (!micRef.publication) return true;
  return micRef.publication.isMuted;
}

// ─── Duration timer ───────────────────────────────────────────────────────────

function DurationClock({ running }: { running: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return <span className="font-mono tabular-nums">{mm}:{ss}</span>;
}

// ─── Breakout Room Transition Helper ──────────────────────────────────────────

function RoomTransitionHandler({
  isSwitching,
  onBeforeDisconnect,
  onDisconnectComplete,
}: {
  isSwitching: boolean;
  onBeforeDisconnect: () => void;
  onDisconnectComplete: () => void;
}) {
  const room = useRoomContext();

  const onBeforeDisconnectRef = useRef(onBeforeDisconnect);
  const onDisconnectCompleteRef = useRef(onDisconnectComplete);
  useEffect(() => { onBeforeDisconnectRef.current = onBeforeDisconnect; });
  useEffect(() => { onDisconnectCompleteRef.current = onDisconnectComplete; });

  const hasDisconnectedRef = useRef(false);

  useEffect(() => {
    if (!isSwitching) {
      hasDisconnectedRef.current = false;
      return;
    }
    if (hasDisconnectedRef.current) return;
    if (!room) return;

    hasDisconnectedRef.current = true;
    onBeforeDisconnectRef.current();

    room.disconnect()
      .then(() => onDisconnectCompleteRef.current())
      .catch((err) => {
        console.error('[RoomTransitionHandler] disconnect error:', err);
        onDisconnectCompleteRef.current();
      });
  }, [isSwitching, room]);

  return null;
}

// ─── Root component ───────────────────────────────────────────────────────────

interface MeetingRoomProps {
  meeting: MeetingInfo;
  userId: string;
  userName: string;
  userEmail: string;
  hostUserId?: string;
}

export default function MeetingRoom({ meeting, userId, userName, userEmail, hostUserId }: MeetingRoomProps) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [joinStatus, setJoinStatus] = useState<'pending' | 'approved' | 'denied'>(
    (userId && userId === hostUserId) ? 'approved' : 'pending',
  );
  const isHost = userId === hostUserId;
  const [loading, setLoading] = useState(!isHost);
  const leftRef = useRef(false);
  const isSwitchingRef = useRef(false);
  const [missingGuestName, setMissingGuestName] = useState(false);
  const [tempGuestName, setTempGuestName] = useState('');

  const {
    targetBreakoutId,
    setTargetBreakoutId,
    isSwitchingRooms,
    setIsSwitchingRooms,
    readyForTokenSwitch,
    setReadyForTokenSwitch,
    initialCheckComplete,
  } = useBreakoutTransition(meeting.meetingId, userId, joinStatus);

  useEffect(() => { isSwitchingRef.current = isSwitchingRooms; }, [isSwitchingRooms]);

  // ── Guest admission ────────────────────────────────────────────────────────
  useEffect(() => {
    if (isHost) {
      return;
    }
    let cancelled = false;

    const gId = !userId
      ? (sessionStorage.getItem('meetspace_guest_id') ||
          Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15))
      : undefined;
    const gName = !userId ? (sessionStorage.getItem('meetspace_guest_name') || undefined) : undefined;

    if (!userId && !gName) {
      queueMicrotask(() => {
        if (!cancelled) {
          setMissingGuestName(true);
          setLoading(false);
        }
      });
      return;
    }

    (async () => {
      if (!cancelled) setLoading(true);
      try {
        sessionStorage.removeItem(MEETING_TOKEN_KEY);
        if (!userId && gId) sessionStorage.setItem('meetspace_guest_id', gId);

        await meetingClientService.joinMeeting(meeting.meetingId, gId, gName);
        const status = await meetingClientService.getJoinRequestStatus(meeting.meetingId, gId);
        if (!cancelled) setJoinStatus(status);
      } catch (err) {
        if (!cancelled) setTokenError((err as Error).message || 'Failed to request admission');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [isHost, meeting.meetingId, userId, missingGuestName]);

  // ── Guest approval polling ─────────────────────────────────────────────────
  useEffect(() => {
    if (isHost || joinStatus !== 'pending') return;
    if (process.env.NEXT_PUBLIC_DISABLE_AUTOMATIC_POLLS === 'true') return;
    let delay = 2000;
    let timerId: ReturnType<typeof setTimeout>;
    let active = true;
    const gId = !userId ? (sessionStorage.getItem('meetspace_guest_id') || undefined) : undefined;

    const poll = async () => {
      try {
        const status = await meetingClientService.getJoinRequestStatus(meeting.meetingId, gId);
        if (!active) return;
        setJoinStatus(status);
        if (status !== 'pending') return;
      } catch { /* transient */ }
      delay = Math.min(delay * 1.5, 10_000);
      timerId = setTimeout(poll, delay);
    };
    timerId = setTimeout(poll, delay);
    return () => { active = false; clearTimeout(timerId); };
  }, [isHost, joinStatus, meeting.meetingId, userId]);

  // ── Token fetch ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (joinStatus !== 'approved') return;
    if (!initialCheckComplete) return;
    if (isSwitchingRooms && !readyForTokenSwitch) return;

    let cancelled = false;

    (async () => {
      if (!cancelled) {
        setLoading(true);
        setTokenError(null);
      }
      try {
        const gId = !userId ? (sessionStorage.getItem('meetspace_guest_id') || undefined) : undefined;
        const gName = !userId ? (sessionStorage.getItem('meetspace_guest_name') || undefined) : undefined;
        const finalUserId = userId || gId || 'unknown';
        const finalUserName = userName || gName || 'Guest';

        const { token: t, url: u } = await getLiveKitToken(
          meeting.meetingId,
          finalUserId,
          {
            name: finalUserName,
            metadata: JSON.stringify({ userId: finalUserId, email: userEmail, name: finalUserName }),
            breakoutRoomId: targetBreakoutId || undefined,
          }
        );
        if (!cancelled) {
          setToken(t);
          setServerUrl(u);
          isSwitchingRef.current = false;
          setIsSwitchingRooms(false);
          setReadyForTokenSwitch(false);
        }
      } catch (err) {
        if (!cancelled) {
          if (targetBreakoutId) {
            toast.error('Breakout room unavailable. Returning to main meeting.');
            isSwitchingRef.current = true;
            setTargetBreakoutId(null);
            setIsSwitchingRooms(true);
            setReadyForTokenSwitch(true);
          } else {
            setTokenError((err as Error).message || 'Failed to get meeting token');
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    joinStatus,
    initialCheckComplete,
    targetBreakoutId,
    readyForTokenSwitch,
    meeting.meetingId,
    userId,
    userName,
    userEmail,
  ]);

  // ── Leave / cleanup ────────────────────────────────────────────────────────
  const handleLeave = useCallback(() => {
    if (leftRef.current || isSwitchingRef.current) return;
    leftRef.current = true;
    sessionStorage.removeItem(MEETING_TOKEN_KEY);
    const gId = !userId ? (sessionStorage.getItem('meetspace_guest_id') || undefined) : undefined;
    void meetingClientService.leaveMeeting(meeting.meetingId, gId).catch(() => undefined);
    router.replace('/dashboard');
  }, [meeting.meetingId, router, userId]);

  useEffect(() => {
    const h = () => {
      sessionStorage.removeItem(MEETING_TOKEN_KEY);
      const gId = !userId ? (sessionStorage.getItem('meetspace_guest_id') || undefined) : undefined;
      const body = gId ? JSON.stringify({ guestId: gId }) : '';
      navigator.sendBeacon(`/api/meetings/${meeting.meetingId}/leave`, body);
    };
    window.addEventListener('pagehide', h);
    return () => window.removeEventListener('pagehide', h);
  }, [meeting.meetingId, userId]);

  // ── Render states ──────────────────────────────────────────────────────────

  if (missingGuestName) {
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-background p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_30%,rgba(124,92,255,0.14),transparent_70%)]"
        />
        <Card className="relative z-10 w-full max-w-md border-border bg-card/90 p-2 shadow-2xl">
          <CardHeader className="space-y-3">
            <BrandLogo size="sm" />
            <div>
              <CardTitle className="text-lg">Join {meeting.title}</CardTitle>
              <CardDescription className="text-xs mt-1">
                Enter your display name before requesting access from the host.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (tempGuestName.trim()) {
                  sessionStorage.setItem('meetspace_guest_name', tempGuestName.trim());
                  setMissingGuestName(false);
                }
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="guestName" className="text-xs font-medium">
                  Your Name
                </Label>
                <Input
                  id="guestName"
                  placeholder="Enter your name"
                  value={tempGuestName}
                  onChange={(e) => setTempGuestName(e.target.value)}
                  required
                  autoFocus
                  className="h-10 bg-background/60"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => router.push('/dashboard')}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!tempGuestName.trim()}>
                  Continue
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if ((loading || !initialCheckComplete) && !isSwitchingRooms) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-background text-muted-foreground">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card shadow-lg">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-medium text-foreground">Connecting to {meeting.title}…</p>
          <p className="text-xs text-muted-foreground">Preparing room credentials</p>
        </div>
      </div>
    );
  }

  if (joinStatus === 'pending' && !isHost) {
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-background p-6 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_30%,rgba(124,92,255,0.14),transparent_70%)]"
        />
        <Card className="relative z-10 w-full max-w-md border-border bg-card/85 p-6 shadow-xl">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandLogo size="sm" />
          </div>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/10 text-amber-400">
            <Clock className="h-6 w-6 animate-pulse" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Waiting for the host</h2>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Your request to join <span className="font-medium text-foreground">{meeting.title}</span> has been sent. Your camera and microphone stay disconnected until the host lets you in.
          </p>
          <Button variant="outline" size="sm" onClick={handleLeave} className="mt-6">
            Leave waiting room
          </Button>
        </Card>
      </div>
    );
  }

  if (joinStatus === 'denied') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 text-center">
        <Card className="w-full max-w-md border-destructive/30 bg-card/85 p-6 shadow-xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
            <XCircle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Join request denied</h2>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            The host did not approve your request to enter this meeting.
          </p>
          <Button variant="outline" size="sm" onClick={handleLeave} className="mt-6">
            Back to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  if (tokenError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 text-center">
        <Card className="w-full max-w-md border-destructive/30 bg-card/85 p-6 shadow-xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
            <WifiOff className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Unable to join room</h2>
          <p className="mt-2 text-xs text-muted-foreground">{tokenError}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>
              Back to Dashboard
            </Button>
            <Button
              size="sm"
              onClick={() => {
                leftRef.current = false;
                setTokenError(null);
                setLoading(true);
              }}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!token || !serverUrl) {
    return isSwitchingRooms ? (
      <div className="relative flex flex-1 flex-col bg-background">
        <div className="absolute inset-0 z-[9999] flex flex-col items-center justify-center gap-3 bg-background/85 backdrop-blur-md">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-foreground">
            {targetBreakoutId ? 'Transitioning to Breakout Room…' : 'Returning to Main Room…'}
          </p>
        </div>
      </div>
    ) : (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-background text-muted-foreground">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-sm">Connecting to meeting…</p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-[#06080D]">
      {isSwitchingRooms && (
        <div className="absolute inset-0 z-[9999] flex flex-col items-center justify-center gap-3 bg-background/85 backdrop-blur-md">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-foreground">
            {targetBreakoutId ? 'Transitioning to Breakout Room…' : 'Returning to Main Room…'}
          </p>
        </div>
      )}
      <LiveKitRoom
        options={roomOptions}
        token={token}
        serverUrl={serverUrl}
        connect
        audio={false}
        video={false}
        onDisconnected={() => {
          if (isSwitchingRef.current) return;
          handleLeave();
        }}
        onError={(err) => {
          if (err.name === 'NotAllowedError' || err.message?.toLowerCase().includes('permission')) {
            console.warn('[LiveKit] Device permission denied:', err.message);
            return;
          }
          if (isSwitchingRef.current) {
            console.debug('[LiveKit] Expected error during room switch:', err.message);
            return;
          }
          console.error('[LiveKit Meeting]', err);
          toast.error('Connection error: ' + err.message);
        }}
        style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}
      >
        <RoomTransitionHandler
          isSwitching={isSwitchingRooms}
          onBeforeDisconnect={() => {
            isSwitchingRef.current = true;
          }}
          onDisconnectComplete={() => {
            setReadyForTokenSwitch(true);
            setToken(null);
            setServerUrl(null);
          }}
        />
        <RoomAudioRenderer />
        <RoomContent meeting={meeting} onLeave={handleLeave} hostUserId={hostUserId} userId={userId} />
      </LiveKitRoom>
    </div>
  );
}

// ─── Inner room ───────────────────────────────────────────────────────────────

function RoomContent({
  meeting,
  onLeave,
  hostUserId,
  userId,
}: {
  meeting: MeetingInfo;
  onLeave: () => void;
  hostUserId?: string;
  userId: string;
}) {
  const connState = useConnectionState();
  const participants = useParticipants();
  const { localParticipant, isScreenShareEnabled } = useLocalParticipant();
  const isConnected = connState === ConnectionState.Connected;

  const isHost = !!(hostUserId && userId === hostUserId);

  const [showPanel, setShowPanel] = useState<'participants' | 'chat' | 'host' | 'whiteboard' | 'breakout' | 'transcript' | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const showPanelRef = useRef<'participants' | 'chat' | 'host' | 'whiteboard' | 'breakout' | 'transcript' | null>(null);

  const [finalTranscripts, setFinalTranscripts] = useState<TranscriptEntry[]>([]);
  const [currentInterims, setCurrentInterims] = useState<Map<string, TranscriptEntry>>(new Map());

  useDataChannel('meetspace-transcript', (msg) => {
    try {
      const str = new TextDecoder().decode(msg.payload);
      const data = JSON.parse(str);
      if (data.type === 'transcript-final') {
        setFinalTranscripts((prev) => [...prev, data]);
        setCurrentInterims((prev) => {
          const next = new Map(prev);
          next.delete(data.speakerId);
          return next;
        });
      } else if (data.type === 'transcript-interim') {
        setCurrentInterims((prev) => {
          const next = new Map(prev);
          next.set(data.speakerId, data);
          return next;
        });
      }
    } catch (e) {
      console.error('Transcript parsing error', e);
    }
  });

  const togglePanel = useCallback((panel: 'participants' | 'chat' | 'host' | 'whiteboard' | 'breakout' | 'transcript') => {
    setShowPanel((p) => {
      const next = p === panel ? null : panel;
      showPanelRef.current = next;
      if (next === 'chat') setUnreadCount(0);
      return next;
    });
  }, []);

  // ── Chat notifications ────────────────────────────────────────────────────
  const { send: sendChatMessage, chatMessages, isSending: chatSending } = useChat();
  const prevMessageCountRef = useRef(0);
  const notifPermRequestedRef = useRef(false);
  const soundPlayingRef = useRef(false);

  useEffect(() => {
    if (notifPermRequestedRef.current) return;
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') {
      notifPermRequestedRef.current = true;
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  const playNotificationSound = useCallback(() => {
    if (soundPlayingRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.25);
      soundPlayingRef.current = true;
      setTimeout(() => { soundPlayingRef.current = false; }, 800);
      osc.onended = () => ctx.close().catch(() => {});
    } catch { /* AudioContext not available */ }
  }, []);

  useEffect(() => {
    const newCount = chatMessages.length;
    const prevCount = prevMessageCountRef.current;

    if (newCount <= prevCount) {
      prevMessageCountRef.current = newCount;
      return;
    }

    const newMessages = chatMessages.slice(prevCount);
    prevMessageCountRef.current = newCount;

    for (const msg of newMessages) {
      const isOwn = msg.from?.identity === localParticipant?.identity;
      if (isOwn) continue;

      const senderName = resolveDisplayName(msg.from?.name, msg.from?.identity);
      const preview = msg.message.length > 50 ? msg.message.slice(0, 50) + '…' : msg.message;

      if (showPanelRef.current !== 'chat') {
        setUnreadCount((c) => c + 1);
      }

      toast.message(`${senderName}: ${preview}`, {
        duration: 4000,
        description: showPanelRef.current !== 'chat' ? 'Click to open chat' : undefined,
        action: showPanelRef.current !== 'chat' ? {
          label: 'Open',
          onClick: () => togglePanel('chat'),
        } : undefined,
      });

      playNotificationSound();

      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted' &&
        document.visibilityState !== 'visible' &&
        showPanelRef.current !== 'chat'
      ) {
        try {
          new Notification(senderName, {
            body: preview,
            tag: 'meeting-chat',
          });
        } catch { /* ignore */ }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatMessages.length]);

  const { toggle: toggleMic, enabled: micEnabled, pending: micPending } = useTrackToggle({ source: Track.Source.Microphone });
  const { toggle: toggleCamera, enabled: cameraEnabled, pending: cameraPending } = useTrackToggle({ source: Track.Source.Camera });
  const { toggle: toggleScreenShare, pending: screenPending } = useTrackToggle({ source: Track.Source.ScreenShare });

  // ── Whiteboard sync & host-controlled permissions ─────────────────────────
  const hostWhiteboardOpenRef = useRef(false);
  const hostAnnotationActiveRef = useRef(false);

  const whiteboardStageSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  const {
    handleLocalChange: whiteboardHandleLocalChange,
    excalidrawApiRef: whiteboardExcalidrawApiRef,
    whiteboardOpen: whiteboardOpenFromSync,
    controllers: whiteboardControllers,
    broadcastVisibility: whiteboardBroadcastVisibility,
    broadcastPermissions: whiteboardBroadcastPermissions,
    syncControllersRef: whiteboardSyncControllersRef,
    requestResync: whiteboardRequestResync,
    clearScene: whiteboardClearScene,
  } = useWhiteboardSync(hostUserId, isHost, 'whiteboard', hostWhiteboardOpenRef, hostAnnotationActiveRef, whiteboardStageSizeRef);

  const handleWhiteboardStageSize = useCallback(
    (size: { width: number; height: number }) => {
      const oldSize = whiteboardStageSizeRef.current;
      whiteboardStageSizeRef.current = size;

      if (
        oldSize.width > 0 && oldSize.height > 0 &&
        size.width > 0 && size.height > 0 &&
        (oldSize.width !== size.width || oldSize.height !== size.height)
      ) {
        const api = whiteboardExcalidrawApiRef.current;
        if (api) {
          const elements = api.getSceneElements();
          if (elements.length > 0) {
            const logical = normalizeElements(elements as unknown as Record<string, unknown>[], oldSize);
            const scaled = denormalizeElements(logical, size);
            api.updateScene({
              elements: scaled as unknown as ExcalidrawElements,
              captureUpdate: 'NEVER',
            });
          }
        }
      }
    },
    [whiteboardExcalidrawApiRef]
  );

  const annotationStageSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  const {
    handleLocalChange: annotationHandleLocalChange,
    excalidrawApiRef: annotationExcalidrawApiRef,
    annotationActive: annotationActiveFromSync,
    broadcastAnnotationState,
    clearScene: annotationClearScene,
  } = useWhiteboardSync(hostUserId, isHost, 'annotation', hostWhiteboardOpenRef, hostAnnotationActiveRef, annotationStageSizeRef);

  const handleAnnotationStageSize = useCallback(
    (size: { width: number; height: number }) => {
      const oldSize = annotationStageSizeRef.current;
      annotationStageSizeRef.current = size;

      if (
        oldSize.width > 0 && oldSize.height > 0 &&
        size.width > 0 && size.height > 0 &&
        (oldSize.width !== size.width || oldSize.height !== size.height)
      ) {
        const api = annotationExcalidrawApiRef.current;
        if (api) {
          const elements = api.getSceneElements();
          if (elements.length > 0) {
            const logical = normalizeElements(elements as unknown as Record<string, unknown>[], oldSize);
            const scaled = denormalizeElements(logical, size);
            api.updateScene({
              elements: scaled as unknown as ExcalidrawElements,
              captureUpdate: 'NEVER',
            });
          }
        }
      }
    },
    [annotationExcalidrawApiRef]
  );

  const [hostWhiteboardOpen, setHostWhiteboardOpen] = useState(false);
  const whiteboardOpen = isHost ? hostWhiteboardOpen : whiteboardOpenFromSync;

  const [hostAnnotationActive, setHostAnnotationActive] = useState(false);
  const annotationActive = isHost ? hostAnnotationActive : annotationActiveFromSync;

  useEffect(() => {
    hostWhiteboardOpenRef.current = hostWhiteboardOpen;
  }, [hostWhiteboardOpen]);

  useEffect(() => {
    hostAnnotationActiveRef.current = hostAnnotationActive;
  }, [hostAnnotationActive]);

  const [hostControllersArray, setHostControllersArray] = useState<string[]>([]);
  const hostControllersSet = useMemo(() => new Set(hostControllersArray), [hostControllersArray]);
  const controllers = isHost ? hostControllersSet : whiteboardControllers;

  const hostWhiteboardOpenMountedRef = useRef(false);
  useEffect(() => {
    if (!isHost) return;
    if (!hostWhiteboardOpenMountedRef.current) {
      hostWhiteboardOpenMountedRef.current = true;
      return;
    }
    whiteboardBroadcastVisibility(hostWhiteboardOpen);
  }, [isHost, hostWhiteboardOpen, whiteboardBroadcastVisibility]);

  const [whiteboardLocked, setWhiteboardLocked] = useState(false);
  const didMountPermissionsRef = useRef(false);
  useEffect(() => {
    if (!isHost) return;
    const effectiveList = whiteboardLocked ? [] : hostControllersArray;
    whiteboardSyncControllersRef(effectiveList);
    if (!didMountPermissionsRef.current) { didMountPermissionsRef.current = true; return; }
    whiteboardBroadcastPermissions(effectiveList);
  }, [isHost, hostControllersArray, whiteboardLocked, whiteboardBroadcastPermissions, whiteboardSyncControllersRef]);

  const prevWhiteboardOpenRef = useRef(false);
  const screenShareActiveRef2 = useRef(false);
  useEffect(() => {
    if (isHost) return;
    const prev = prevWhiteboardOpenRef.current;
    prevWhiteboardOpenRef.current = whiteboardOpen;
    if (whiteboardOpen && !prev) {
      setShowPanel('whiteboard');
      setTimeout(() => whiteboardRequestResync(), 200);
    } else if (!whiteboardOpen && prev && showPanel === 'whiteboard') {
      setShowPanel(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, whiteboardOpen]);

  const hostGiveWhiteboardControl = useCallback((identity: string) => {
    if (!isHost) return;
    setHostControllersArray((list) => (list.includes(identity) ? list : [...list, identity]));
  }, [isHost]);

  const hostRemoveWhiteboardControl = useCallback((identity: string) => {
    if (!isHost) return;
    setHostControllersArray((list) => list.filter((id) => id !== identity));
  }, [isHost]);

  const handleToggleAnnotation = useCallback(() => {
    if (!isHost) return;
    setHostAnnotationActive((prev) => {
      const next = !prev;
      broadcastAnnotationState(next);
      if (!next && !whiteboardLocked) {
        annotationClearScene();
      }
      return next;
    });
  }, [isHost, broadcastAnnotationState, whiteboardLocked, annotationClearScene]);

  const hostAnnotationMountedRef = useRef(false);
  useEffect(() => {
    if (!isHost) return;
    if (!hostAnnotationMountedRef.current) {
      hostAnnotationMountedRef.current = true;
      return;
    }
    broadcastAnnotationState(hostAnnotationActive);
  }, [isHost, hostAnnotationActive, broadcastAnnotationState]);

  // ── Host controls ─────────────────────────────────────────────────────────
  const [isLocked, setIsLocked] = useState(false);

  const toggleWhiteboardLock = useCallback(async () => {
    setWhiteboardLocked((locked) => {
      const newLocked = !locked;
      if (newLocked && whiteboardExcalidrawApiRef.current) {
        (async () => {
          try {
            const api = whiteboardExcalidrawApiRef.current;
            if (!api) return;
            const elements = api.getSceneElements();
            const appState = api.getAppState();
            const files = api.getFiles?.();

            if (elements && elements.length > 0) {
              const { exportToCanvas } = await import('@excalidraw/excalidraw');
              const canvas = await exportToCanvas({
                elements,
                appState,
                files,
                type: 'png',
              });
              const dataUrl = canvas.toDataURL('image/png');
              await meetingClientService.saveWhiteboard(meeting.meetingId, dataUrl);
            }
          } catch (error) {
            console.error('[WHITEBOARD] Failed to save whiteboard on lock:', error);
          }
        })();
      }
      return newLocked;
    });
  }, [meeting.meetingId, whiteboardExcalidrawApiRef]);

  const [removingIdentity, setRemovingIdentity] = useState<string | null>(null);
  const [endingMeeting, setEndingMeeting] = useState(false);

  const notifiedJoinRequestsRef = useRef(new Set<string>());
  const meetingIdRef = useRef(meeting.meetingId);
  useEffect(() => { meetingIdRef.current = meeting.meetingId; }, [meeting.meetingId]);

  useEffect(() => {
    if (!isHost) return;
    if (process.env.NEXT_PUBLIC_DISABLE_AUTOMATIC_POLLS === 'true') return;
    let active = true;
    let timerId: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const requests = await meetingClientService.getPendingJoinRequests(meetingIdRef.current);
        if (!active) return;
        for (const request of requests) {
          if (notifiedJoinRequestsRef.current.has(request.userId)) continue;
          notifiedJoinRequestsRef.current.add(request.userId);
          toast(`${request.name} wants to join`, {
            duration: Infinity,
            action: {
              label: 'Allow',
              onClick: async () => {
                notifiedJoinRequestsRef.current.delete(request.userId);
                try {
                  await meetingClientService.decideJoinRequest(meetingIdRef.current, request.userId, true);
                  toast.success(`${request.name} was allowed into the meeting`);
                } catch (err) { toast.error((err as Error).message || 'Could not approve join request'); }
              },
            },
            cancel: {
              label: 'Deny',
              onClick: async () => {
                notifiedJoinRequestsRef.current.delete(request.userId);
                try {
                  await meetingClientService.decideJoinRequest(meetingIdRef.current, request.userId, false);
                  toast.message(`${request.name}'s join request was denied`);
                } catch (err) { toast.error((err as Error).message || 'Could not deny join request'); }
              },
            },
          });
        }
      } catch { /* transient */ }
      if (active) timerId = setTimeout(poll, 2000);
    };

    void poll();
    return () => { active = false; clearTimeout(timerId); };
  }, [isHost]);

  const handleEndMeeting = useCallback(async () => {
    if (!window.confirm('End this meeting for everyone?')) return;
    setEndingMeeting(true);
    try {
      await meetingClientService.endMeeting(meeting._id);
      onLeave();
    } catch (err) {
      toast.error('Could not end meeting: ' + (err as Error).message);
      setEndingMeeting(false);
    }
  }, [meeting._id, onLeave]);

  const handleRemoveParticipant = useCallback(async (identity: string, displayName: string) => {
    if (!window.confirm(`Remove ${displayName} from the meeting?`)) return;
    setRemovingIdentity(identity);
    try {
      await meetingClientService.removeParticipant(meeting.meetingId, identity);
      toast.success(`${displayName} was removed`);
    } catch (err) {
      toast.error('Could not remove participant: ' + (err as Error).message);
    } finally {
      setRemovingIdentity(null);
    }
  }, [meeting.meetingId]);

  const handleLockMeeting = useCallback(() => {
    setIsLocked((l) => !l);
    toast.info(isLocked ? 'Meeting unlocked (placeholder)' : 'Meeting locked (placeholder)');
  }, [isLocked]);

  const handleCopyInviteLink = useCallback(() => {
    const link = `${window.location.origin}/meeting/${meeting.meetingId}`;
    navigator.clipboard
      .writeText(link)
      .then(() => toast.success('Meeting link copied'))
      .catch(() => toast.error('Could not copy link'));
  }, [meeting.meetingId]);

  const handleScreenShare = useCallback(async () => {
    try {
      await toggleScreenShare();
    } catch (err) {
      const msg = (err as Error)?.message ?? '';
      if (!msg.toLowerCase().includes('cancel') && !msg.toLowerCase().includes('permission')) {
        toast.error('Could not start screen share: ' + msg);
      }
    }
  }, [toggleScreenShare]);

  const handleMic = useCallback(async () => {
    try { await toggleMic(); } catch (err) { toast.error('Mic toggle failed: ' + (err as Error).message); }
  }, [toggleMic]);

  const handleCamera = useCallback(async () => {
    try { await toggleCamera(); } catch (err) { toast.error('Camera toggle failed: ' + (err as Error).message); }
  }, [toggleCamera]);

  const allCameraTracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }],
    { onlySubscribed: false },
  );
  const allMicTracks = useTracks(
    [{ source: Track.Source.Microphone, withPlaceholder: true }],
    { onlySubscribed: false },
  );
  const allScreenShareTracks = useTracks(
    [{ source: Track.Source.ScreenShare, withPlaceholder: false }],
    { onlySubscribed: false },
  );

  const activeScreenShare = allScreenShareTracks[0] as TrackReferenceOrPlaceholder | undefined;
  const screenShareActive = !!activeScreenShare;

  const cameraByIdentity = useMemo(() => {
    const map = new Map<string, TrackReferenceOrPlaceholder>();
    for (const ref of allCameraTracks) map.set(ref.participant.identity, ref);
    return map;
  }, [allCameraTracks]);

  const micByIdentity = useMemo(() => {
    const map = new Map<string, TrackReferenceOrPlaceholder>();
    for (const ref of allMicTracks) map.set(ref.participant.identity, ref);
    return map;
  }, [allMicTracks]);

  const screenShareByIdentity = useMemo(() => {
    const map = new Map<string, true>();
    for (const ref of allScreenShareTracks) map.set(ref.participant.identity, true);
    return map;
  }, [allScreenShareTracks]);

  const localIsSharing = isScreenShareEnabled;

  useEffect(() => {
    screenShareActiveRef2.current = screenShareActive;
  }, [screenShareActive]);

  const toggleHostWhiteboard = useCallback(() => {
    const next = !hostWhiteboardOpen;
    setHostWhiteboardOpen(next);
    whiteboardBroadcastVisibility(next);
    if (!next && !whiteboardLocked) {
      whiteboardClearScene();
    }
    if (next) {
      setShowPanel('whiteboard');
    } else {
      setShowPanel((p) => (p === 'whiteboard' ? null : p));
    }
  }, [hostWhiteboardOpen, whiteboardBroadcastVisibility, whiteboardLocked, whiteboardClearScene]);

  const toggleParticipantWhiteboard = useCallback(() => {
    if (showPanel === 'whiteboard') {
      setShowPanel(null);
    } else {
      setShowPanel('whiteboard');
      setTimeout(() => whiteboardRequestResync(), 200);
    }
  }, [showPanel, whiteboardRequestResync]);

  if (connState === ConnectionState.Connecting) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#06080D] text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-foreground">Joining {meeting.title}…</p>
      </div>
    );
  }

  if (connState === ConnectionState.Disconnected) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#06080D] p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Disconnected</h2>
        <p className="text-xs text-muted-foreground">You have been disconnected from the meeting.</p>
        <Button variant="outline" size="sm" onClick={onLeave}>
          Return to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[#06080D]">
      {/* Top Meeting Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-[#0B0E16]/95 px-3 sm:px-5 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size="sm" showWordmark={false} />
          <div className="h-4 w-px bg-border hidden sm:block" />
          <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
            {meeting.title}
          </h1>
          <button
            type="button"
            onClick={handleCopyInviteLink}
            className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border/80 bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            title="Copy meeting invite link"
          >
            <Hash className="h-3 w-3" />
            {meeting.meetingId}
            <Copy className="ml-0.5 h-2.5 w-2.5 opacity-70" />
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <DurationClock running={isConnected} />
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            <span className="tabular-nums font-medium text-foreground">{participants.length}</span>
          </div>

          {screenShareActive && (
            <Badge variant="outline" className="hidden md:inline-flex gap-1 border-sky-500/30 bg-sky-500/10 text-sky-400 text-[11px]">
              <Monitor className="h-3 w-3" />
              Presenting
            </Badge>
          )}

          <StatusBadge
            status={connStatusKey(connState)}
            label={connLabel(connState)}
            className="hidden xs:inline-flex sm:inline-flex"
          />
        </div>
      </header>

      {/* Body: Main Stage + Right Collapsible Panels */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
          {screenShareActive && activeScreenShare ? (
            <div className="flex flex-1 min-h-0 flex-col overflow-hidden bg-black md:flex-row">
              <div className="relative flex flex-1 min-h-0 flex-col">
                <ScreenShareView
                  screenShareTrackRef={activeScreenShare}
                  sharerName={
                    resolveDisplayName(activeScreenShare.participant.name, activeScreenShare.participant.identity) +
                    (localIsSharing && activeScreenShare.participant.identity === localParticipant?.identity ? ' (You)' : '')
                  }
                  isLocalSharer={localIsSharing && activeScreenShare.participant.identity === localParticipant?.identity}
                  onStopShare={handleScreenShare}
                  onStageSize={handleAnnotationStageSize}
                >
                  {/* Annotation overlay — ALWAYS mounted inside ScreenShareView */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      pointerEvents: annotationActive ? 'auto' : 'none',
                      opacity: annotationActive ? 1 : 0,
                    }}
                  >
                    <WhiteboardPanel
                      meetingId={meeting.meetingId}
                      isHost={isHost}
                      whiteboardLocked={whiteboardLocked}
                      localIdentity={localParticipant?.identity || userId}
                      onToggleLock={toggleWhiteboardLock}
                      annotationMode
                      onClose={handleToggleAnnotation}
                      controllers={controllers}
                      excalidrawApiRef={annotationExcalidrawApiRef}
                      onLocalChange={annotationHandleLocalChange}
                      onStageSize={handleAnnotationStageSize}
                    />
                  </div>
                </ScreenShareView>
              </div>

              {showPanel !== 'participants' && (
                <div className="flex h-32 shrink-0 gap-2 overflow-x-auto border-t border-border/70 bg-[#0B0E16] p-2 md:h-auto md:w-60 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-t-0 md:border-l md:p-3 lg:w-68">
                  {participants.map((participant) => {
                    const isLocal = participant.identity === localParticipant?.identity;
                    return (
                      <div key={participant.identity} className="h-full w-40 shrink-0 md:h-auto md:w-full">
                        <ThumbnailTile
                          participant={participant}
                          cameraRef={cameraByIdentity.get(participant.identity)}
                          micRef={micByIdentity.get(participant.identity)}
                          isLocal={isLocal}
                          isHost={!!hostUserId && participant.identity === hostUserId}
                          localCameraEnabled={isLocal ? cameraEnabled : undefined}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-hidden p-2.5 sm:p-4">
              <VideoGrid
                participants={participants}
                localParticipant={localParticipant ?? undefined}
                hostUserId={hostUserId}
                cameraByIdentity={cameraByIdentity}
                micByIdentity={micByIdentity}
                localCameraEnabled={cameraEnabled}
              />
            </div>
          )}
        </div>

        {/* Participant Panel */}
        {showPanel === 'participants' && (
          <ParticipantPanel
            participants={participants}
            localParticipant={localParticipant ?? undefined}
            hostUserId={hostUserId}
            micByIdentity={micByIdentity}
            cameraByIdentity={cameraByIdentity}
            screenShareByIdentity={screenShareByIdentity}
            onClose={() => setShowPanel(null)}
            isLocalHost={isHost}
            controllers={controllers}
            onGiveWhiteboardControl={isHost ? hostGiveWhiteboardControl : undefined}
            onRemoveWhiteboardControl={isHost ? hostRemoveWhiteboardControl : undefined}
          />
        )}

        {/* Chat Panel */}
        {showPanel === 'chat' && (
          <ChatPanel
            messages={chatMessages}
            localIdentity={localParticipant?.identity}
            onSend={sendChatMessage}
            isSending={chatSending}
            onClose={() => setShowPanel(null)}
          />
        )}

        {/* Transcript Panel */}
        {showPanel === 'transcript' && (
          <TranscriptPanel
            onClose={() => setShowPanel(null)}
            finalTranscripts={finalTranscripts}
            currentInterims={currentInterims}
          />
        )}

        {/* Whiteboard Panel (normal sidebar) */}
        {whiteboardOpen && !screenShareActive && (
          <WhiteboardPanel
            meetingId={meeting.meetingId}
            isHost={isHost}
            whiteboardLocked={whiteboardLocked}
            localIdentity={localParticipant?.identity || userId}
            onToggleLock={toggleWhiteboardLock}
            controllers={controllers}
            excalidrawApiRef={whiteboardExcalidrawApiRef}
            onLocalChange={whiteboardHandleLocalChange}
            onStageSize={handleWhiteboardStageSize}
            onClose={() => {
              setShowPanel(null);
              if (isHost) {
                setHostWhiteboardOpen(false);
                if (!whiteboardLocked) {
                  whiteboardClearScene();
                }
              }
            }}
          />
        )}

        {/* Host Controls Panel */}
        {showPanel === 'host' && isHost && (
          <HostControlsPanel
            participants={participants}
            localIdentity={localParticipant?.identity}
            isLocked={isLocked}
            removingIdentity={removingIdentity}
            endingMeeting={endingMeeting}
            onEndMeeting={handleEndMeeting}
            onRemoveParticipant={handleRemoveParticipant}
            onLockMeeting={handleLockMeeting}
            onClose={() => setShowPanel(null)}
          />
        )}

        {/* Breakout Rooms Panel */}
        {showPanel === 'breakout' && isHost && (
          <HostBreakoutPanel
            meetingId={meeting.meetingId}
            participants={participants}
            onClose={() => setShowPanel(null)}
          />
        )}
      </div>

      {/* Bottom Meeting Toolbar */}
      <footer className="flex h-20 shrink-0 items-center justify-center border-t border-border/80 bg-[#0B0E16]/95 px-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Primary Media Controls */}
          <ControlButton
            active={micEnabled}
            activeIcon={<Mic className="h-4 w-4 sm:h-5 sm:w-5" />}
            inactiveIcon={<MicOff className="h-4 w-4 sm:h-5 sm:w-5" />}
            activeLabel="Mute"
            inactiveLabel="Unmute"
            onToggle={handleMic}
            disabled={micPending}
          />
          <ControlButton
            active={cameraEnabled}
            activeIcon={<Video className="h-4 w-4 sm:h-5 sm:w-5" />}
            inactiveIcon={<VideoOff className="h-4 w-4 sm:h-5 sm:w-5" />}
            activeLabel="Stop video"
            inactiveLabel="Start video"
            onToggle={handleCamera}
            disabled={cameraPending}
          />

          {isScreenShareEnabled ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="destructive"
                    className="h-11 rounded-full bg-destructive px-4 font-semibold text-white shadow-lg hover:bg-destructive/90 gap-2"
                    onClick={handleScreenShare}
                    disabled={screenPending}
                  />
                }
              >
                {screenPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MonitorOff className="h-4 w-4" />}
                <span className="hidden sm:inline text-xs">Stop Share</span>
              </TooltipTrigger>
              <TooltipContent>Stop sharing your screen</TooltipContent>
            </Tooltip>
          ) : (
            <ControlButton
              active={false}
              activeIcon={<MonitorOff className="h-4 w-4 sm:h-5 sm:w-5" />}
              inactiveIcon={<MonitorUp className="h-4 w-4 sm:h-5 sm:w-5" />}
              activeLabel="Stop share"
              inactiveLabel="Share"
              onToggle={handleScreenShare}
              disabled={screenPending}
              neutralInactive
            />
          )}

          {screenShareActive && isHost && (
            <ControlButton
              active={annotationActive}
              activeIcon={<PenTool className="h-4 w-4 sm:h-5 sm:w-5" />}
              inactiveIcon={<PenTool className="h-4 w-4 sm:h-5 sm:w-5" />}
              activeLabel="Stop Annotate"
              inactiveLabel="Annotate"
              onToggle={handleToggleAnnotation}
              highlight={annotationActive}
              neutralInactive
            />
          )}

          <div className="mx-1 h-7 w-px bg-border/80 hidden sm:block" />

          {/* Chat with unread badge */}
          <div className="relative flex flex-col items-center gap-1">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant={showPanel === 'chat' ? 'default' : 'secondary'}
                    className={`h-11 w-11 rounded-full p-0 transition-all ${
                      showPanel === 'chat'
                        ? 'bg-primary text-primary-foreground shadow-md shadow-primary/30'
                        : 'bg-secondary/80 text-foreground hover:bg-secondary'
                    }`}
                    onClick={() => togglePanel('chat')}
                    aria-label={showPanel === 'chat' ? 'Hide chat' : 'Show chat'}
                    aria-pressed={showPanel === 'chat'}
                  />
                }
              >
                <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5" />
              </TooltipTrigger>
              <TooltipContent>{showPanel === 'chat' ? 'Hide chat' : 'Chat'}</TooltipContent>
            </Tooltip>
            {unreadCount > 0 && showPanel !== 'chat' && (
              <span
                className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] cursor-pointer items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white shadow"
                onClick={() => { setUnreadCount(0); togglePanel('chat'); }}
                aria-label={`${unreadCount} unread messages, click to open chat`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setUnreadCount(0);
                    togglePanel('chat');
                  }
                }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
            <span className="hidden text-[10px] text-muted-foreground md:block">Chat</span>
          </div>

          {/* People */}
          <ControlButton
            active={showPanel === 'participants'}
            activeIcon={<Users className="h-4 w-4 sm:h-5 sm:w-5" />}
            inactiveIcon={<Users className="h-4 w-4 sm:h-5 sm:w-5" />}
            activeLabel="People"
            inactiveLabel="People"
            onToggle={() => togglePanel('participants')}
            highlight={showPanel === 'participants'}
            neutralInactive
          />

          {/* Desktop Collaboration & Host Controls */}
          <div className="hidden md:flex items-center gap-2.5">
            {isHost ? (
              <ControlButton
                active={whiteboardOpen}
                activeIcon={<PenTool className="h-5 w-5" />}
                inactiveIcon={<PenTool className="h-5 w-5" />}
                activeLabel="Whiteboard"
                inactiveLabel="Whiteboard"
                onToggle={toggleHostWhiteboard}
                highlight={whiteboardOpen}
                neutralInactive
              />
            ) : (
              <ControlButton
                active={showPanel === 'whiteboard'}
                activeIcon={<PenTool className="h-5 w-5" />}
                inactiveIcon={<PenTool className="h-5 w-5" />}
                activeLabel="Whiteboard"
                inactiveLabel="Whiteboard"
                onToggle={toggleParticipantWhiteboard}
                highlight={showPanel === 'whiteboard'}
                neutralInactive
              />
            )}

            <ControlButton
              active={showPanel === 'transcript'}
              activeIcon={<Captions className="h-5 w-5" />}
              inactiveIcon={<Captions className="h-5 w-5" />}
              activeLabel="Transcript"
              inactiveLabel="Transcript"
              onToggle={() => togglePanel('transcript')}
              highlight={showPanel === 'transcript'}
              neutralInactive
            />

            {isHost && (
              <>
                <ControlButton
                  active={showPanel === 'breakout'}
                  activeIcon={<Layers className="h-5 w-5" />}
                  inactiveIcon={<Layers className="h-5 w-5" />}
                  activeLabel="Breakout"
                  inactiveLabel="Breakout"
                  onToggle={() => togglePanel('breakout')}
                  highlight={showPanel === 'breakout'}
                  neutralInactive
                />
                <ControlButton
                  active={showPanel === 'host'}
                  activeIcon={<ShieldAlert className="h-5 w-5" />}
                  inactiveIcon={<ShieldAlert className="h-5 w-5" />}
                  activeLabel="Host"
                  inactiveLabel="Host"
                  onToggle={() => togglePanel('host')}
                  highlight={showPanel === 'host'}
                  neutralInactive
                />
              </>
            )}
          </div>

          {/* Mobile Overflow ("More") */}
          <div className="md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="secondary"
                    className="h-11 w-11 rounded-full bg-secondary/80 p-0 text-foreground"
                    aria-label="More meeting options"
                  />
                }
              >
                <MoreHorizontal className="h-5 w-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="w-48">
                <DropdownMenuItem onClick={isHost ? toggleHostWhiteboard : toggleParticipantWhiteboard}>
                  <PenTool className="h-4 w-4" />
                  Whiteboard
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => togglePanel('transcript')}>
                  <Captions className="h-4 w-4" />
                  Live Transcript
                </DropdownMenuItem>
                {isHost && (
                  <>
                    <DropdownMenuItem onClick={() => togglePanel('breakout')}>
                      <Layers className="h-4 w-4" />
                      Breakout Rooms
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => togglePanel('host')}>
                      <ShieldAlert className="h-4 w-4" />
                      Host Controls
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="mx-1 h-7 w-px bg-border/80" />

          {/* Leave Meeting */}
          <div className="flex flex-col items-center gap-1">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="destructive"
                    className="h-11 rounded-full bg-destructive px-4 font-semibold text-white shadow-lg shadow-destructive/20 hover:bg-destructive/90 gap-2"
                    onClick={onLeave}
                    aria-label="Leave meeting"
                  />
                }
              >
                <PhoneOff className="h-4 w-4" />
                <span className="hidden sm:inline text-xs">Leave</span>
              </TooltipTrigger>
              <TooltipContent>Leave meeting</TooltipContent>
            </Tooltip>
            <span className="hidden text-[10px] text-transparent md:block select-none">.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ─── Thumbnail tile (screen-share layout) ────────────────────────────────────

function ThumbnailTile({
  participant,
  cameraRef,
  micRef,
  isLocal,
  isHost,
  localCameraEnabled,
}: {
  participant: Participant;
  cameraRef: TrackReferenceOrPlaceholder | undefined;
  micRef: TrackReferenceOrPlaceholder | undefined;
  isLocal: boolean;
  isHost: boolean;
  localCameraEnabled: boolean | undefined;
}) {
  const { name, identity } = useParticipantInfo({ participant });
  const isSpeaking = useIsSpeaking(participant);
  const micMuted = isMicMuted(micRef);
  const hasLiveCamera = !!cameraRef && 'publication' in cameraRef && !!cameraRef.publication && !cameraRef.publication.isMuted;
  const showCamera = isLocal ? (localCameraEnabled ?? false) && hasLiveCamera : hasLiveCamera;
  const label = resolveDisplayName(name, identity);
  const abbr = makeInitials(label);

  return (
    <div
      className={`relative flex aspect-video h-full w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-[#0E131F] transition-all duration-150 md:h-auto ${
        isSpeaking ? 'border-emerald-400/80 ring-2 ring-emerald-400/50' : 'border-border/80'
      }`}
    >
      {showCamera && cameraRef && 'publication' in cameraRef && cameraRef.publication ? (
        <VideoTrack trackRef={cameraRef} className="absolute inset-0 h-full w-full object-cover" style={{ objectFit: 'cover' }} />
      ) : (
        <Avatar className="h-10 w-10 border border-border">
          <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
            {abbr || <VideoOff className="h-4 w-4 opacity-40" />}
          </AvatarFallback>
        </Avatar>
      )}
      {isHost && (
        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-semibold text-amber-300">
          <Crown className="h-2.5 w-2.5" />
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-2 py-1">
        <span className="truncate text-[10px] font-medium text-white">{isLocal ? 'You' : label}</span>
        {micMuted && <MicOff className="h-3 w-3 shrink-0 text-rose-400" />}
      </div>
    </div>
  );
}

// ─── Video grid ───────────────────────────────────────────────────────────────

function VideoGrid({
  participants,
  localParticipant,
  hostUserId,
  cameraByIdentity,
  micByIdentity,
  localCameraEnabled,
}: {
  participants: Participant[];
  localParticipant: Participant | undefined;
  hostUserId: string | undefined;
  cameraByIdentity: Map<string, TrackReferenceOrPlaceholder>;
  micByIdentity: Map<string, TrackReferenceOrPlaceholder>;
  localCameraEnabled: boolean;
}) {
  const count = participants.length;

  let cols = 1;
  let rows = 1;

  if (count === 1) {
    cols = 1; rows = 1;
  } else if (count === 2) {
    cols = 2; rows = 1;
  } else if (count <= 4) {
    cols = 2; rows = 2;
  } else if (count <= 6) {
    cols = 3; rows = 2;
  } else if (count <= 9) {
    cols = 3; rows = 3;
  } else if (count <= 12) {
    cols = 4; rows = 3;
  } else {
    cols = 4;
    rows = Math.ceil(count / 4);
  }

  if (count === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Waiting for participants…
      </div>
    );
  }

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gap: '12px',
    height: '100%',
    width: '100%',
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
    gridTemplateRows: count > 12 ? 'repeat(auto-fill, minmax(180px, 1fr))' : `repeat(${rows}, minmax(0, 1fr))`,
  };

  return (
    <div style={gridStyle} className={count > 12 ? 'overflow-y-auto content-start' : 'place-items-center'}>
      {participants.map((participant) => {
        const isLocal = participant.identity === localParticipant?.identity;
        return (
          <ParticipantTile
            key={participant.identity}
            participant={participant}
            cameraRef={cameraByIdentity.get(participant.identity)}
            micRef={micByIdentity.get(participant.identity)}
            isLocal={isLocal}
            isHost={!!hostUserId && participant.identity === hostUserId}
            localCameraEnabled={isLocal ? localCameraEnabled : undefined}
          />
        );
      })}
    </div>
  );
}

// ─── Participant tile ─────────────────────────────────────────────────────────

function ParticipantTile({
  participant,
  cameraRef,
  micRef,
  isLocal,
  isHost,
  localCameraEnabled,
}: {
  participant: Participant;
  cameraRef: TrackReferenceOrPlaceholder | undefined;
  micRef: TrackReferenceOrPlaceholder | undefined;
  isLocal: boolean;
  isHost: boolean;
  localCameraEnabled: boolean | undefined;
}) {
  const { name, identity } = useParticipantInfo({ participant });
  const isSpeaking = useIsSpeaking(participant);
  const micMuted = isMicMuted(micRef);
  const hasLiveCamera = !!cameraRef && 'publication' in cameraRef && !!cameraRef.publication && !cameraRef.publication.isMuted;
  const showCamera = isLocal ? (localCameraEnabled ?? false) && hasLiveCamera : hasLiveCamera;
  const label = resolveDisplayName(name, identity);
  const abbr = makeInitials(label);

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 items-center justify-center">
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-br from-[#121726] to-[#0B0E17] transition-all duration-200 ${
          isSpeaking
            ? 'border-emerald-400/80 ring-2 ring-emerald-400/50 shadow-[0_0_28px_-8px_rgba(16,185,129,0.55)]'
            : 'border-border/80'
        }`}
      >
        {isHost && (
          <div className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300 backdrop-blur-sm">
            <Crown className="h-3 w-3" />
            Host
          </div>
        )}

        {showCamera && cameraRef && 'publication' in cameraRef && cameraRef.publication ? (
          <VideoTrack trackRef={cameraRef} className="absolute inset-0 h-full w-full object-cover" style={{ objectFit: 'cover' }} />
        ) : (
          <div className="flex flex-col items-center gap-3">
            <Avatar className="h-20 w-20 border-2 border-primary/25 shadow-lg">
              <AvatarFallback className="bg-primary/15 text-xl font-semibold text-primary">
                {abbr || <VideoOff className="h-7 w-7 opacity-40" />}
              </AvatarFallback>
            </Avatar>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/50 px-2.5 py-0.5 text-[11px] text-muted-foreground">
              <VideoOff className="h-3 w-3" />
              Camera off
            </span>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-xs font-medium text-white">
              {isLocal ? `${label} (You)` : label}
            </span>
            {isSpeaking && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                Speaking
              </span>
            )}
          </div>
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              micMuted ? 'bg-rose-500/80 text-white' : 'bg-white/15 text-white'
            }`}
            title={micMuted ? 'Muted' : 'Mic active'}
          >
            {micMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Control button ───────────────────────────────────────────────────────────

function ControlButton({
  active,
  activeIcon,
  inactiveIcon,
  activeLabel,
  inactiveLabel,
  onToggle,
  highlight,
  disabled,
  neutralInactive,
}: {
  active: boolean;
  activeIcon: React.ReactNode;
  inactiveIcon: React.ReactNode;
  activeLabel: string;
  inactiveLabel: string;
  onToggle: () => void;
  highlight?: boolean;
  disabled?: boolean;
  neutralInactive?: boolean;
}) {
  const label = active ? activeLabel : inactiveLabel;
  return (
    <div className="flex flex-col items-center gap-1">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant={active ? (highlight ? 'default' : 'secondary') : 'outline'}
              className={`h-11 w-11 rounded-full p-0 transition-all ${
                active && highlight
                  ? 'bg-primary text-primary-foreground border-0 shadow-md shadow-primary/30'
                  : active
                    ? 'bg-secondary/90 text-foreground border-border hover:bg-secondary'
                    : neutralInactive
                      ? 'bg-secondary/60 border-border text-muted-foreground hover:text-foreground hover:bg-secondary'
                      : 'border-destructive/60 bg-destructive/15 text-destructive hover:bg-destructive/25'
              }`}
              onClick={onToggle}
              disabled={disabled}
              aria-label={label}
              aria-pressed={active}
            />
          }
        >
          {disabled ? <Loader2 className="h-4 w-4 animate-spin" /> : (active ? activeIcon : inactiveIcon)}
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <span className="hidden text-[10px] text-muted-foreground md:block">{label}</span>
    </div>
  );
}

// ─── Participant Panel ────────────────────────────────────────────────────────

function ParticipantPanel({
  participants,
  localParticipant,
  hostUserId,
  micByIdentity,
  cameraByIdentity,
  screenShareByIdentity,
  onClose,
  isLocalHost,
  controllers,
  onGiveWhiteboardControl,
  onRemoveWhiteboardControl,
}: {
  participants: Participant[];
  localParticipant: Participant | undefined;
  hostUserId: string | undefined;
  micByIdentity: Map<string, TrackReferenceOrPlaceholder>;
  cameraByIdentity: Map<string, TrackReferenceOrPlaceholder>;
  screenShareByIdentity: Map<string, true>;
  onClose: () => void;
  isLocalHost: boolean;
  controllers: ReadonlySet<string>;
  onGiveWhiteboardControl?: (identity: string) => void;
  onRemoveWhiteboardControl?: (identity: string) => void;
}) {
  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex h-full w-full flex-col border-l border-border bg-card/95 backdrop-blur-md sm:static sm:z-auto sm:w-80 shrink-0">
      <div className="flex items-center justify-between border-b border-border px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">
            People
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">({participants.length})</span>
          </span>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close participants panel">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {participants.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">No participants yet</p>
        ) : (
          participants.map((participant) => (
            <PanelRow
              key={participant.identity}
              participant={participant}
              isLocal={participant.identity === localParticipant?.identity}
              isHost={!!hostUserId && participant.identity === hostUserId}
              micRef={micByIdentity.get(participant.identity)}
              cameraRef={cameraByIdentity.get(participant.identity)}
              isScreenSharing={screenShareByIdentity.has(participant.identity)}
              isLocalHost={isLocalHost}
              hasWhiteboardControl={controllers.has(participant.identity)}
              onGiveWhiteboardControl={onGiveWhiteboardControl}
              onRemoveWhiteboardControl={onRemoveWhiteboardControl}
            />
          ))
        )}
      </div>
    </aside>
  );
}

function PanelRow({
  participant,
  isLocal,
  isHost,
  micRef,
  cameraRef,
  isScreenSharing,
  isLocalHost,
  hasWhiteboardControl,
  onGiveWhiteboardControl,
  onRemoveWhiteboardControl,
}: {
  participant: Participant;
  isLocal: boolean;
  isHost: boolean;
  micRef: TrackReferenceOrPlaceholder | undefined;
  cameraRef: TrackReferenceOrPlaceholder | undefined;
  isScreenSharing: boolean;
  isLocalHost: boolean;
  hasWhiteboardControl: boolean;
  onGiveWhiteboardControl?: (identity: string) => void;
  onRemoveWhiteboardControl?: (identity: string) => void;
}) {
  const { name, identity } = useParticipantInfo({ participant });
  const isSpeaking = useIsSpeaking(participant);

  const micMuted = isMicMuted(micRef);
  const cameraOff =
    !cameraRef ||
    !('publication' in cameraRef) ||
    !cameraRef.publication ||
    cameraRef.publication.isMuted;

  const label = resolveDisplayName(name, identity);
  const abbr = makeInitials(label);

  return (
    <div className="flex flex-col gap-1.5 px-4 py-2.5 transition-colors hover:bg-muted/40">
      <div className="flex items-center gap-3">
        <div className={`relative shrink-0 rounded-full p-0.5 transition-colors ${isSpeaking ? 'bg-emerald-400' : 'bg-transparent'}`}>
          <Avatar className="h-8 w-8 border border-border">
            <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
              {abbr}
            </AvatarFallback>
          </Avatar>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="truncate text-sm font-medium text-foreground">
              {label}{isLocal ? ' (You)' : ''}
            </span>
            {isHost && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400 shrink-0">
                <Crown className="h-2.5 w-2.5" />Host
              </span>
            )}
            {hasWhiteboardControl && (
              <span className="inline-flex items-center gap-0.5 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary shrink-0">
                <PenTool className="h-2.5 w-2.5" />Drawing
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2.5">
            <span className={`flex items-center text-[10px] ${micMuted ? 'text-rose-400' : 'text-muted-foreground'}`}>
              {micMuted ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
            </span>
            <span className={`flex items-center text-[10px] ${cameraOff ? 'text-rose-400' : 'text-muted-foreground'}`}>
              {cameraOff ? <VideoOff className="h-3 w-3" /> : <Video className="h-3 w-3" />}
            </span>
            {isScreenSharing && (
              <span className="flex items-center text-[10px] text-sky-400" title="Sharing screen">
                <Monitor className="h-3 w-3" />
              </span>
            )}
          </div>
        </div>
      </div>

      {isLocalHost && !isLocal && !isHost && (
        <div className="flex gap-1.5 pl-11">
          {hasWhiteboardControl ? (
            <button
              type="button"
              onClick={() => onRemoveWhiteboardControl?.(participant.identity)}
              className="flex items-center gap-1 rounded-md border border-primary/30 bg-primary/15 px-2 py-1 text-[10px] font-medium text-primary transition-colors hover:bg-primary/25"
              disabled={!participant.identity}
            >
              <PenTool className="h-3 w-3" />
              Remove Drawing
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onGiveWhiteboardControl?.(participant.identity)}
              className="flex items-center gap-1 rounded-md border border-border bg-muted/60 px-2 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              disabled={!participant.identity}
            >
              <PenTool className="h-3 w-3" />
              Allow Drawing
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Chat Panel ───────────────────────────────────────────────────────────────

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function ChatPanel({
  messages,
  localIdentity,
  onSend,
  isSending,
  onClose,
}: {
  messages: ReceivedChatMessage[];
  localIdentity: string | undefined;
  onSend: (text: string) => Promise<ReceivedChatMessage>;
  isSending: boolean;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [width, setWidth] = useState(340);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isDragging = useRef(false);

  const startDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';

    const onMouseMove = (ev: MouseEvent) => {
      if (!isDragging.current) return;
      const newWidth = document.body.clientWidth - ev.clientX;
      if (newWidth >= 320 && newWidth <= 560) {
        setWidth(newWidth);
      }
    };

    const onMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = useCallback(async () => {
    const text = draft.trim();
    if (!text || isSending) return;
    setDraft('');
    try {
      await onSend(text);
    } catch {
      toast.error('Failed to send message');
    }
  }, [draft, isSending, onSend]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  return (
    <aside
      style={{ ['--chat-width' as string]: `${width}px` }}
      className="fixed inset-y-0 right-0 z-40 flex h-full w-full shrink-0 flex-col border-l border-border bg-card/95 backdrop-blur-md sm:static sm:z-auto sm:w-[var(--chat-width)] relative"
    >
      <div
        className="absolute bottom-0 left-0 top-0 z-40 -ml-[3px] hidden w-1.5 cursor-col-resize transition-colors hover:bg-primary/60 sm:block"
        onMouseDown={startDrag}
        title="Drag to resize"
      />

      <div className="flex items-center justify-between border-b border-border px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Meeting Chat</span>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close chat">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <MessageSquare className="h-8 w-8 opacity-25" />
            <p className="text-xs font-medium text-foreground">No messages yet</p>
            <p className="text-[11px]">Share links or notes with everyone in the room.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.from?.identity === localIdentity;
            const senderName = resolveDisplayName(msg.from?.name, msg.from?.identity);
            return (
              <div key={msg.id} className={`flex flex-col gap-1 ${isOwn ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-baseline gap-1.5 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                  <span className="max-w-[140px] truncate text-[11px] font-semibold text-muted-foreground">
                    {isOwn ? 'You' : senderName}
                  </span>
                  <span className="text-[10px] text-muted-foreground/70 shrink-0">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    isOwn
                      ? 'rounded-tr-sm bg-primary text-primary-foreground'
                      : 'rounded-tl-sm border border-border/70 bg-muted/70 text-foreground'
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border p-3 shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message everyone… (Enter to send)"
            rows={2}
            className="min-h-[38px] max-h-32 flex-1 resize-y overflow-y-auto rounded-xl border border-input bg-background/60 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/40"
            aria-label="Chat message"
          />
          <Button
            onClick={handleSend}
            disabled={!draft.trim() || isSending}
            size="icon"
            className="h-9 w-9 shrink-0 rounded-full"
            aria-label="Send message"
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <p className="mt-1 ml-1 text-[10px] text-muted-foreground/60">
          Shift+Enter for new line
        </p>
      </div>
    </aside>
  );
}

// ─── Host Controls Panel ──────────────────────────────────────────────────────

function HostControlsPanel({
  participants,
  localIdentity,
  isLocked,
  removingIdentity,
  endingMeeting,
  onEndMeeting,
  onRemoveParticipant,
  onLockMeeting,
  onClose,
}: {
  participants: Participant[];
  localIdentity: string | undefined;
  isLocked: boolean;
  removingIdentity: string | null;
  endingMeeting: boolean;
  onEndMeeting: () => void;
  onRemoveParticipant: (identity: string, name: string) => void;
  onLockMeeting: () => void;
  onClose: () => void;
}) {
  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex h-full w-full flex-col border-l border-border bg-card/95 backdrop-blur-md sm:static sm:z-auto sm:w-80 shrink-0">
      <div className="flex items-center justify-between border-b border-border px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-rose-400" />
          <span className="text-sm font-semibold text-foreground">Host Controls</span>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close host controls">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <section className="space-y-2">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Meeting Actions
          </h4>

          <Button
            variant="outline"
            className="w-full justify-start gap-2 text-xs"
            onClick={onLockMeeting}
          >
            <Lock className="h-3.5 w-3.5" />
            {isLocked ? 'Unlock Meeting' : 'Lock Meeting'}
            {isLocked && (
              <span className="ml-auto rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
                Locked
              </span>
            )}
          </Button>

          <Button
            variant="destructive"
            className="w-full justify-start gap-2 text-xs"
            onClick={onEndMeeting}
            disabled={endingMeeting}
          >
            {endingMeeting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
            End Meeting for Everyone
          </Button>
        </section>

        <section className="space-y-2">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Participants ({participants.length})
          </h4>

          {participants.length === 0 ? (
            <p className="text-xs text-muted-foreground">No participants</p>
          ) : (
            <div className="space-y-1">
              {participants.map((p) => {
                const isLocal = p.identity === localIdentity;
                const name = resolveDisplayName(p.name, p.identity);
                const isRemoving = removingIdentity === p.identity;
                return (
                  <div
                    key={p.identity}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 hover:bg-muted/50"
                  >
                    <Avatar className="h-7 w-7 shrink-0 border border-border">
                      <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">
                        {makeInitials(name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex-1 truncate text-xs font-medium text-foreground">
                      {name}{isLocal ? ' (You)' : ''}
                    </span>
                    {!isLocal && (
                      <button
                        type="button"
                        onClick={() => onRemoveParticipant(p.identity, name)}
                        disabled={!!isRemoving}
                        className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive disabled:opacity-50"
                        title={`Remove ${name}`}
                        aria-label={`Remove ${name}`}
                      >
                        {isRemoving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <UserMinus className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}

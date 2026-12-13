'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { meetingClientService } from '@/services/client/meeting.service';
import { Loader2, AlertCircle, LogIn } from 'lucide-react';

interface JoinMeetingDialogProps {
  trigger?: React.ReactElement;
}

export function JoinMeetingDialog({ trigger }: JoinMeetingDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meetingId, setMeetingId] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestId] = useState(
    () =>
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15)
  );
  const router = useRouter();

  useEffect(() => {
    if (open && isLoggedIn === null) {
      fetch('/api/auth/me', { cache: 'no-store' })
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json().catch(() => null);
            setIsLoggedIn(!!data?.success);
          } else {
            setIsLoggedIn(false);
          }
        })
        .catch(() => setIsLoggedIn(false));
    }
  }, [open, isLoggedIn]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingId.trim()) return;

    // Accept either a bare meeting ID or a full URL (e.g. pasted from clipboard).
    let resolvedId = meetingId.trim();
    try {
      const url = new URL(resolvedId);
      const segments = url.pathname.split('/').filter(Boolean);
      resolvedId = segments[segments.length - 1] ?? resolvedId;
    } catch {
      // Not a URL — use as-is
    }

    setLoading(true);
    setError(null);
    try {
      await meetingClientService.joinMeeting(
        resolvedId,
        isLoggedIn ? undefined : guestId,
        isLoggedIn ? undefined : guestName
      );

      if (!isLoggedIn) {
        sessionStorage.setItem('meetspace_guest_id', guestId);
        sessionStorage.setItem('meetspace_guest_name', guestName);
      }

      setOpen(false);
      router.push(`/meeting/${resolvedId}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to join meeting';
      if (msg.toLowerCase().includes('unauthorized')) {
        setIsLoggedIn(false);
        setError('Please provide a name to join as a guest.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger || <Button variant="outline">Join Meeting</Button>} />
      <DialogContent className="sm:max-w-[420px] p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Join a Meeting</DialogTitle>
          <DialogDescription>
            Paste a meeting link or enter the 10-character meeting code.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="meetingId" className="text-xs font-medium">
              Meeting ID or Link
            </Label>
            <Input
              id="meetingId"
              required
              placeholder="e.g. 29af26bd68 or https://.../meeting/29af26bd68"
              value={meetingId}
              onChange={(e) => setMeetingId(e.target.value)}
              className="h-10 bg-background/60"
            />
          </div>

          {isLoggedIn === false && (
            <div className="space-y-1.5">
              <Label htmlFor="guestName" className="text-xs font-medium">
                Your Display Name
              </Label>
              <Input
                id="guestName"
                required
                placeholder="Enter your name to join as guest"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="h-10 bg-background/60"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !meetingId.trim()}
              className="gap-1.5"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              Join Room
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

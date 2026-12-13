'use client';

import { useState } from 'react';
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
import { Loader2, Video, CalendarClock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface CreateMeetingDialogProps {
  onSuccess?: () => void;
  trigger?: React.ReactElement;
  defaultMeetingType?: 'instant' | 'scheduled';
}

const DEFAULT_SETTINGS = {
  allowChat: true,
  allowCamera: true,
  allowMic: true,
  allowScreenShare: true,
  waitingRoom: false,
};

export function CreateMeetingDialog({
  onSuccess,
  trigger,
  defaultMeetingType = 'instant',
}: CreateMeetingDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [meetingType, setMeetingType] = useState<'instant' | 'scheduled'>(defaultMeetingType);
  const [scheduledFor, setScheduledFor] = useState('');
  const [scheduledForError, setScheduledForError] = useState<string | null>(null);

  const [isPrivate] = useState(false);
  const [settings] = useState(DEFAULT_SETTINGS);

  const resetForm = () => {
    setTitle('');
    setMeetingType(defaultMeetingType);
    setScheduledFor('');
    setScheduledForError(null);
    setError(null);
  };

  const validate = (): boolean => {
    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return false;
    }
    if (meetingType === 'scheduled') {
      if (!scheduledFor) {
        setScheduledForError('Please select a date and time.');
        return false;
      }
      const picked = new Date(scheduledFor);
      if (isNaN(picked.getTime())) {
        setScheduledForError('Invalid date and time.');
        return false;
      }
      if (picked <= new Date()) {
        setScheduledForError('Scheduled time must be in the future.');
        return false;
      }
    }
    setScheduledForError(null);
    setError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError(null);
    try {
      await meetingClientService.createMeeting({
        title: title.trim(),
        isInstant: meetingType === 'instant',
        isPrivate,
        duration: undefined,
        scheduledFor:
          meetingType === 'scheduled' && scheduledFor
            ? new Date(scheduledFor).toISOString()
            : undefined,
        settings,
      });
      toast.success('Meeting created successfully!');
      setOpen(false);
      resetForm();
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      if (Array.isArray(err)) {
        const msg = err
          .map((item: { message?: string }) => item.message)
          .filter(Boolean)
          .join(', ');
        setError(msg || 'Failed to create meeting');
        toast.error(msg || 'Failed to create meeting');
      } else {
        const msg = err instanceof Error ? err.message : 'Failed to create meeting';
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetForm();
      }}
    >
      <DialogTrigger
        render={
          trigger || <Button id="create-meeting-trigger">Create Meeting</Button>
        }
      />
      <DialogContent className="sm:max-w-[460px] p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            {meetingType === 'scheduled' ? 'Schedule a Meeting' : 'Create a Meeting'}
          </DialogTitle>
          <DialogDescription>
            Set a meeting title and choose whether to start right away or schedule for later.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-2">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-medium">
              Meeting Title
            </Label>
            <Input
              id="title"
              placeholder="e.g. Weekly Engineering Sync"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              className="h-10 bg-background/60"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Meeting Type</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMeetingType('instant');
                  setScheduledForError(null);
                }}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-all',
                  meetingType === 'instant'
                    ? 'border-primary/50 bg-primary/10 text-foreground ring-1 ring-primary/30'
                    : 'border-border bg-background/40 text-muted-foreground hover:text-foreground'
                )}
              >
                <Video className="h-4 w-4 text-primary shrink-0" />
                <div>
                  <div>Instant</div>
                  <div className="text-[10px] font-normal text-muted-foreground">Start now</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMeetingType('scheduled')}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-all',
                  meetingType === 'scheduled'
                    ? 'border-primary/50 bg-primary/10 text-foreground ring-1 ring-primary/30'
                    : 'border-border bg-background/40 text-muted-foreground hover:text-foreground'
                )}
              >
                <CalendarClock className="h-4 w-4 text-sky-400 shrink-0" />
                <div>
                  <div>Scheduled</div>
                  <div className="text-[10px] font-normal text-muted-foreground">Pick a time</div>
                </div>
              </button>
            </div>
          </div>

          {meetingType === 'scheduled' && (
            <div className="space-y-1.5">
              <Label htmlFor="scheduledFor" className="text-xs font-medium">
                Date &amp; Time
              </Label>
              <Input
                id="scheduledFor"
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => {
                  setScheduledFor(e.target.value);
                  setScheduledForError(null);
                }}
                className="h-10 bg-background/60"
              />
              {scheduledForError && (
                <p className="text-xs text-destructive">{scheduledForError}</p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="gap-1.5">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {meetingType === 'scheduled' ? 'Schedule Meeting' : 'Create Meeting'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

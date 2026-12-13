'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { PageHeader } from '@/components/shared/PageHeader';
import { User, Mail, Shield, Calendar, Video, Bot, Loader2, LogOut, Check } from 'lucide-react';
import { toast } from 'sonner';

interface ProfileClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
  };
  stats: {
    meetingsCount: number;
    interviewsCount: number;
  };
}

export function ProfileClient({ user, stats }: ProfileClientProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to update profile');
      }
      toast.success('Profile updated');
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        router.push('/login');
        router.refresh();
      }
    } catch {
      toast.error('Failed to log out');
      setLoggingOut(false);
    }
  };

  const displayName = user.name || user.email.split('@')[0];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Profile"
        description="Manage your account identity and view your workspace activity."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Summary Column */}
        <div className="space-y-5">
          <Card className="border-border/80 bg-card/60">
            <CardContent className="flex flex-col items-center pt-6 text-center">
              <UserAvatar name={displayName} email={user.email} size="xl" />
              <h3 className="mt-4 text-base font-semibold text-foreground">{displayName}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground break-all">{user.email}</p>
              <Badge
                variant="outline"
                className="mt-3 border-primary/30 bg-primary/10 text-primary text-[10px] uppercase tracking-wider"
              >
                {user.role}
              </Badge>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card/60">
            <CardHeader className="pb-3 border-b border-border/60">
              <CardTitle className="text-sm font-semibold">Workspace Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Video className="h-3.5 w-3.5 text-primary" />
                  Meetings
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {stats.meetingsCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Bot className="h-3.5 w-3.5 text-sky-400" />
                  AI Interviews
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {stats.interviewsCount}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border/60">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  Member since
                </span>
                <span className="font-medium text-foreground">
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        year: 'numeric',
                      })
                    : '—'}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Forms Column */}
        <div className="md:col-span-2 space-y-5">
          <Card className="border-border/80 bg-card/60">
            <form onSubmit={handleSaveName}>
              <CardHeader className="border-b border-border/60 pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <User className="h-4 w-4 text-primary" />
                  Personal Information
                </CardTitle>
                <CardDescription className="text-xs">
                  Update the display name shown in your workspace and meetings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-medium">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="h-10 bg-background/60"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={user.email}
                    disabled
                    className="h-10 bg-muted/50 text-muted-foreground"
                  />
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    Email address is tied to your login credentials and cannot be modified.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="border-t border-border/60 bg-transparent pt-4 justify-end">
                <Button type="submit" disabled={saving} className="gap-1.5">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </CardFooter>
            </form>
          </Card>

          <Card className="border-border/80 bg-card/60">
            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 pb-4">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="h-4 w-4 text-primary" />
                  Account Session
                </CardTitle>
                <CardDescription className="text-xs">
                  Manage your active authentication session.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-foreground">Signed in via HTTP-only JWT cookie</p>
                <p className="text-[11px] text-muted-foreground">
                  Log out to clear your session cookie on this browser.
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleLogout}
                disabled={loggingOut}
                className="gap-1.5 shrink-0"
              >
                {loggingOut ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                Log out
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

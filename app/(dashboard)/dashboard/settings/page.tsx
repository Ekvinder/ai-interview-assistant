'use client';

import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/shared/PageHeader';
import {
  Bell,
  MonitorSmartphone,
  Mic,
  Volume2,
  Globe,
  Shield,
  Sliders,
  Info,
} from 'lucide-react';

function ReadOnlyBadge({ label = 'Managed in room' }: { label?: string }) {
  return (
    <Badge
      variant="outline"
      className="border-border bg-muted/60 text-[10px] font-medium text-muted-foreground"
    >
      {label}
    </Badge>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Settings"
        description="Review workspace defaults, appearance, and device configuration."
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/25 bg-sky-500/5 px-4 py-3 text-xs text-muted-foreground">
        <Info className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
        <span>
          MeetSpace manages microphone, camera, and screen-share permissions per browser session inside each active meeting room. Account-level preference persistence is not yet enabled on the backend, so preview controls below are read-only.
        </span>
      </div>

      <div className="space-y-5">
        {/* General */}
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sliders className="h-4 w-4 text-primary" />
                General
              </CardTitle>
              <CardDescription className="text-xs">
                Regional and interface language settings.
              </CardDescription>
            </div>
            <ReadOnlyBadge label="Not persisted" />
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-2 max-w-sm">
              <Label htmlFor="language" className="flex items-center gap-2 text-xs">
                <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                Interface Language
              </Label>
              <select
                id="language"
                disabled
                defaultValue="English (US)"
                className="flex h-9 w-full rounded-lg border border-input bg-muted/40 px-3 text-xs text-muted-foreground cursor-not-allowed"
              >
                <option>English (US)</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Audio and Video */}
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Mic className="h-4 w-4 text-primary" />
                Audio &amp; Video
              </CardTitle>
              <CardDescription className="text-xs">
                LiveKit requests browser microphone and camera access when you toggle them in a room.
              </CardDescription>
            </div>
            <ReadOnlyBadge label="Browser controlled" />
          </CardHeader>
          <CardContent className="grid gap-4 pt-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="mic" className="flex items-center gap-2 text-xs">
                <Mic className="h-3.5 w-3.5 text-muted-foreground" />
                Microphone Input
              </Label>
              <select
                id="mic"
                disabled
                defaultValue="System Default"
                className="flex h-9 w-full rounded-lg border border-input bg-muted/40 px-3 text-xs text-muted-foreground cursor-not-allowed"
              >
                <option>System Default (Browser Selected)</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="speaker" className="flex items-center gap-2 text-xs">
                <Volume2 className="h-3.5 w-3.5 text-muted-foreground" />
                Audio Output
              </Label>
              <select
                id="speaker"
                disabled
                defaultValue="System Default"
                className="flex h-9 w-full rounded-lg border border-input bg-muted/40 px-3 text-xs text-muted-foreground cursor-not-allowed"
              >
                <option>System Default (Browser Selected)</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="h-4 w-4 text-primary" />
                Notifications
              </CardTitle>
              <CardDescription className="text-xs">
                In-meeting chat alerts and browser notifications are controlled in-room.
              </CardDescription>
            </div>
            <ReadOnlyBadge label="Not persisted" />
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3">
              <div>
                <p className="text-xs font-medium text-foreground">In-Meeting Chat Sounds &amp; Alerts</p>
                <p className="text-[11px] text-muted-foreground">
                  Plays a subtle chime and toast when chat messages arrive while the drawer is closed.
                </p>
              </div>
              <Badge variant="outline" className="border-emerald-500/25 bg-emerald-500/10 text-emerald-400 text-[10px]">
                Active in Room
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <MonitorSmartphone className="h-4 w-4 text-primary" />
                Appearance
              </CardTitle>
              <CardDescription className="text-xs">
                Interface color scheme across workspace and meeting rooms.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3.5">
              <div>
                <p className="text-xs font-medium text-foreground">Deep Navy Dark Theme</p>
                <p className="text-[11px] text-muted-foreground">
                  Optimized for low eye strain during long calls and whiteboarding sessions.
                </p>
              </div>
              <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary text-[11px]">
                Dark Active
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Privacy */}
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Shield className="h-4 w-4 text-primary" />
                Privacy &amp; Access
              </CardTitle>
              <CardDescription className="text-xs">
                Default security policies enforced by the MeetSpace backend.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4 text-xs text-muted-foreground">
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3">
              <span>Host approval gate for non-host joiners</span>
              <Badge variant="outline" className="border-emerald-500/25 bg-emerald-500/10 text-emerald-400 text-[10px]">
                Enforced
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3">
              <span>HTTP-only signed JWT session cookie</span>
              <Badge variant="outline" className="border-emerald-500/25 bg-emerald-500/10 text-emerald-400 text-[10px]">
                Enforced
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

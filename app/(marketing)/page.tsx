'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { JoinMeetingDialog } from '@/components/dashboard/JoinMeetingDialog';
import {
  Video,
  ShieldCheck,
  MonitorUp,
  MessageSquare,
  PenTool,
  Layers,
  Bot,
  ArrowRight,
  Mic,
  Users,
  Sparkles,
  CheckCircle2,
  Lock,
  Captions,
  PhoneOff,
  Clock,
} from 'lucide-react';

const CORE_FEATURES = [
  {
    icon: Video,
    title: 'Low-Latency HD Video',
    description: 'Adaptive WebRTC streams powered by LiveKit keep calls crisp across desktop, tablet, and mobile.',
  },
  {
    icon: ShieldCheck,
    title: 'Host Waiting Room Gate',
    description: 'Approve or deny guests in real time before any media tracks or room tokens are issued.',
  },
  {
    icon: MonitorUp,
    title: 'Sharp Screen Sharing',
    description: 'VP9-tuned 15fps screen capture keeps code, slides, and UI walkthroughs razor sharp without buffering.',
  },
  {
    icon: MessageSquare,
    title: 'In-Meeting Live Chat',
    description: 'Resizable chat drawer with unread badges, sound alerts, and instant link sharing.',
  },
  {
    icon: PenTool,
    title: 'Collaborative Whiteboard',
    description: 'Full Excalidraw canvas synced over DataChannels with host-controlled drawing permissions.',
  },
  {
    icon: Layers,
    title: 'Dynamic Breakout Rooms',
    description: 'Split teams into focused rooms and bring everyone back to the main stage in one click.',
  },
  {
    icon: Captions,
    title: 'Live Transcript Drawer',
    description: 'Follow spoken conversation in real time and review saved transcripts after the call ends.',
  },
  {
    icon: Bot,
    title: 'AI Interview Mode',
    description: 'Practice role-specific technical and behavioral interviews with live Gemini AI sessions.',
  },
];

export default function MarketingPage() {
  return (
    <div className="relative overflow-hidden">
      {/* Subtle top ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[540px] bg-[radial-gradient(ellipse_75%_50%_at_50%_-10%,rgba(124,92,255,0.22),transparent_70%)]"
      />

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Badge
            variant="outline"
            className="mb-6 border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Built for engineering syncs, workshops &amp; interviews
          </Badge>

          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.08]">
            Video meetings built for{' '}
            <span className="bg-gradient-to-r from-primary via-indigo-400 to-sky-400 bg-clip-text text-transparent">
              real collaboration
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            MeetSpace brings HD WebRTC rooms, live screen-share annotations, Excalidraw whiteboarding, breakout rooms, and AI interview prep into one fast, browser-native workspace.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" className="h-11 w-full px-6 text-sm font-medium shadow-lg shadow-primary/25 sm:w-auto gap-2">
                Start Meeting
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>

            <a href="#features" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="h-11 w-full px-6 text-sm font-medium sm:w-auto">
                Explore Features
              </Button>
            </a>

            <JoinMeetingDialog
              trigger={
                <Button variant="ghost" size="lg" className="h-11 w-full px-5 text-sm font-medium text-muted-foreground hover:text-foreground sm:w-auto">
                  Join with Code
                </Button>
              }
            />
          </div>
        </div>

        {/* Realistic Product Mockup */}
        <div className="mx-auto mt-14 max-w-5xl">
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-[#0B0E16] shadow-2xl shadow-black/50 ring-1 ring-white/5">
            {/* Mockup top bar */}
            <div className="flex items-center justify-between border-b border-border/70 bg-[#0E121D] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                </div>
                <div className="h-4 w-px bg-border" />
                <span className="text-xs font-medium text-foreground">Q4 Architecture Review</span>
                <span className="hidden sm:inline-flex items-center rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  #9f4a21c8e0
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Connected
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  24:18
                </span>
              </div>
            </div>

            {/* Mockup stage + right whiteboard/chat split */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-3 p-4 lg:col-span-8">
                {/* Speaker active tile */}
                <div className="relative flex aspect-video flex-col justify-between overflow-hidden rounded-xl border border-emerald-500/50 bg-gradient-to-br from-[#161C2E] to-[#0F1320] p-3 ring-1 ring-emerald-500/30">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                      Host
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                      <Mic className="h-3 w-3" />
                    </span>
                  </div>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/20 text-sm font-semibold text-primary ring-2 ring-primary/30">
                    AR
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">Alex Rivera (You)</span>
                    <span className="text-[10px] text-emerald-400">Speaking</span>
                  </div>
                </div>

                {/* Participant 2 */}
                <div className="relative flex aspect-video flex-col justify-between overflow-hidden rounded-xl border border-border/80 bg-[#121725] p-3">
                  <div className="flex justify-end">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/5 text-muted-foreground">
                      <Mic className="h-3 w-3" />
                    </span>
                  </div>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/15 text-sm font-semibold text-sky-400 ring-1 ring-sky-500/30">
                    MC
                  </div>
                  <span className="text-xs font-medium text-foreground">Maya Chen</span>
                </div>

                {/* Participant 3 */}
                <div className="relative flex aspect-video flex-col justify-between overflow-hidden rounded-xl border border-border/80 bg-[#121725] p-3">
                  <div className="flex justify-end">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                      <Mic className="h-3 w-3" />
                    </span>
                  </div>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/15 text-sm font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
                    DK
                  </div>
                  <span className="text-xs font-medium text-foreground">Devon Kapoor</span>
                </div>

                {/* Participant 4 */}
                <div className="relative flex aspect-video flex-col justify-between overflow-hidden rounded-xl border border-border/80 bg-[#121725] p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                      <PenTool className="h-2.5 w-2.5" />
                      Drawing
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/5 text-muted-foreground">
                      <Mic className="h-3 w-3" />
                    </span>
                  </div>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-sm font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                    SL
                  </div>
                  <span className="text-xs font-medium text-foreground">Sofia Lin</span>
                </div>
              </div>

              {/* Mini collaborative sidebar preview */}
              <div className="flex flex-col justify-between border-t border-border/70 bg-[#0D111B] p-4 lg:col-span-4 lg:border-t-0 lg:border-l">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <PenTool className="h-3.5 w-3.5 text-primary" />
                      Live Whiteboard
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground">
                      <Lock className="h-2.5 w-2.5" />
                      Host Synced
                    </span>
                  </div>

                  {/* Diagram preview */}
                  <div className="rounded-xl border border-border/70 bg-[#141928] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="rounded-lg border border-primary/40 bg-primary/15 px-2.5 py-1.5 text-[11px] font-medium text-primary">
                        API Gateway
                      </div>
                      <div className="h-px flex-1 bg-border" />
                      <div className="rounded-lg border border-sky-400/40 bg-sky-400/10 px-2.5 py-1.5 text-[11px] font-medium text-sky-300">
                        LiveKit SFU
                      </div>
                    </div>
                    <div className="flex justify-center">
                      <div className="h-4 w-px bg-border" />
                    </div>
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-center text-[11px] font-medium text-emerald-300">
                      DataChannel State Sync
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-border/60 pt-3">
                  <div className="rounded-lg bg-muted/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">Maya:</span> Updated the WebRTC latency targets.
                  </div>
                  <div className="rounded-lg bg-primary/15 px-2.5 py-1.5 text-[11px] text-foreground">
                    <span className="font-medium text-primary">You:</span> Looks clean — let&apos;s split into breakout rooms.
                  </div>
                </div>
              </div>
            </div>

            {/* Mockup bottom control dock */}
            <div className="flex items-center justify-center gap-2.5 border-t border-border/70 bg-[#0E121D] px-4 py-3">
              {[Mic, Video, MonitorUp, PenTool, Users, MessageSquare, Layers].map((Icon, idx) => (
                <span
                  key={idx}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                    idx === 3
                      ? 'border-primary/40 bg-primary/20 text-primary'
                      : 'border-border/80 bg-secondary/70 text-muted-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              ))}
              <span className="ml-2 flex h-9 items-center gap-1.5 rounded-full bg-destructive/90 px-3.5 text-xs font-medium text-white">
                <PhoneOff className="h-3.5 w-3.5" />
                Leave
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="border-t border-border/60 bg-card/20 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Everything required to run focused, interactive sessions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Designed for teams who want instant browser rooms without sacrificing host control, visual collaboration, or reliability.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-xl border border-border/80 bg-card/70 p-5 transition-all hover:border-primary/40 hover:bg-card"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                  <feature.icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-foreground">{feature.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Collaboration, Whiteboard & Screen Annotations */}
      <section id="collaboration" className="border-t border-border/60 py-20">
        <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <Badge variant="outline" className="border-sky-500/30 bg-sky-500/10 text-sky-400">
                Whiteboard &amp; Screen Annotation
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Draw together on an infinite canvas or directly over shared screens
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Powered by Excalidraw and LiveKit DataChannels, hosts can open the whiteboard for every participant, grant or revoke individual drawing permissions, and annotate live screen shares with aspect-locked coordinates.
              </p>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  Host-authoritative drawing permissions per participant
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  Resolution-independent screen-share annotation overlay
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  Automatic late-joiner scene synchronization
                </li>
              </ul>
            </div>

            {/* UI Preview Card */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <MonitorUp className="h-4 w-4 text-sky-400" />
                  Screen Share + Annotation Overlay
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  <PenTool className="h-3 w-3" />
                  Annotating
                </span>
              </div>
              <div className="mt-4 rounded-xl border border-border/70 bg-[#0A0D14] p-5">
                <div className="space-y-3 font-mono text-xs text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span className="text-sky-400">export async function joinRoom()</span>
                    <span className="rounded border border-primary/50 bg-primary/15 px-2 py-0.5 text-[10px] text-primary">
                      Highlighted by Host
                    </span>
                  </div>
                  <div className="rounded-lg border border-dashed border-amber-400/50 bg-amber-400/5 p-3 text-amber-200/90">
                    const token = await getLiveKitToken(meetingId, identity);
                  </div>
                  <div className="text-muted-foreground/70">
                    {'// Annotations stay aligned across any viewport aspect ratio'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Breakout Rooms */}
          <div id="breakout" className="grid items-center gap-10 lg:grid-cols-2">
            <div className="order-2 lg:order-1 rounded-2xl border border-border bg-card p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Layers className="h-4 w-4 text-primary" />
                  Breakout Rooms
                </div>
                <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px]">
                  Active Session
                </Badge>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Design Critique</span>
                    <span className="text-[11px] text-muted-foreground">3 members</span>
                  </div>
                  <div className="flex -space-x-1.5">
                    {['MC', 'SL', 'JD'].map((init) => (
                      <span
                        key={init}
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-background bg-primary/20 text-[10px] font-semibold text-primary"
                      >
                        {init}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Backend Sync</span>
                    <span className="text-[11px] text-muted-foreground">2 members</span>
                  </div>
                  <div className="flex -space-x-1.5">
                    {['AR', 'DK'].map((init) => (
                      <span
                        key={init}
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-background bg-sky-500/20 text-[10px] font-semibold text-sky-400"
                      >
                        {init}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 space-y-5">
              <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
                Breakout Orchestration
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Seamless breakout rooms without dropped connections
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Create custom sub-rooms, assign both signed-in team members and guests, and transition participants cleanly between rooms and the main meeting without page reloads.
              </p>
            </div>
          </div>

          {/* AI Interview Assistant */}
          <div id="ai-interview" className="rounded-2xl border border-border/80 bg-gradient-to-br from-card via-card to-primary/5 p-6 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
                  <Bot className="mr-1.5 h-3.5 w-3.5" />
                  AI Interview Assistant
                </Badge>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Practice technical &amp; behavioral interviews with Gemini Live
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Configure your target role, experience level, difficulty, and duration. Enter a dedicated interview room with real-time AI dialogue and session tracking.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link href="/dashboard/interview/new">
                    <Button className="gap-2">
                      Launch AI Interview
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/dashboard/history">
                    <Button variant="outline">View Interview History</Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-border bg-[#0B0E16] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                  <span className="text-xs font-medium text-foreground">Frontend Engineer · Medium</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400">
                    AI Listening
                  </span>
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="rounded-lg bg-muted/70 p-2.5 text-muted-foreground">
                    <span className="block text-[10px] font-semibold text-primary mb-0.5">AI Interviewer</span>
                    Welcome! Could you briefly introduce yourself and walk me through a challenging frontend performance issue you solved?
                  </div>
                  <div className="rounded-lg bg-primary/15 p-2.5 text-foreground ml-6">
                    <span className="block text-[10px] font-semibold text-sky-400 mb-0.5">Candidate</span>
                    Sure — I reduced re-renders in a real-time collaborative canvas by memoizing track maps...
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-border/60 bg-card/20 py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Quick answers about joining, hosting, and security.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border/80 bg-card/70 p-5">
              <h3 className="text-sm font-semibold text-foreground">Do participants need an account?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                No. Guests can join with a meeting ID or shareable link and enter their name before requesting host admission.
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-card/70 p-5">
              <h3 className="text-sm font-semibold text-foreground">Do I need to install an app?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                MeetSpace runs directly in modern desktop and mobile browsers with zero downloads or extensions.
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-card/70 p-5">
              <h3 className="text-sm font-semibold text-foreground">How does host approval work?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Non-host participants wait outside LiveKit until the host clicks Allow, ensuring unauthorized users never receive a room token.
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-card/70 p-5">
              <h3 className="text-sm font-semibold text-foreground">Can everyone draw on the whiteboard?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                By default the host controls the canvas and can grant or revoke drawing access for any participant from the People panel.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ArrowLeft, CheckCircle2, ShieldCheck, Video, PenTool } from 'lucide-react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-background text-foreground lg:grid-cols-2">
      {/* Left Brand Presentation */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-[#0B0E16] p-10 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_20%_10%,rgba(124,92,255,0.22),transparent_65%),radial-gradient(ellipse_60%_50%_at_90%_90%,rgba(56,189,248,0.14),transparent_65%)]"
        />

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo href="/" size="md" />
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Button>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground leading-tight">
              Run sharper meetings, workshops &amp; technical interviews.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Sign in to create instant or scheduled rooms, manage waiting-room approvals, collaborate on synced whiteboards, and review past sessions.
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-border/80 bg-card/60 p-4 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Video className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-foreground">HD Rooms &amp; Breakout Orchestration</p>
                <p className="text-xs text-muted-foreground">Seamless WebRTC video, screen sharing, and sub-room transitions.</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <PenTool className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-foreground">Live Whiteboard &amp; Screen Annotations</p>
                <p className="text-xs text-muted-foreground">Host-controlled Excalidraw canvas synced across every participant.</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-foreground">Host-Gated Admission</p>
                <p className="text-xs text-muted-foreground">Approve or deny incoming guests before room access is granted.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>Encrypted HTTP-only session authentication</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="relative flex flex-col justify-center px-4 py-12 sm:px-8 lg:px-12">
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <BrandLogo href="/" size="sm" />
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Button>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-[400px]">{children}</div>
      </div>
    </div>
  );
}

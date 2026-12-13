import { ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { getCurrentUser } from '@/lib/auth';
import { ArrowRight } from 'lucide-react';

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" size="md" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground">
            <a href="#features" className="transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#collaboration" className="transition-colors hover:text-foreground">
              Whiteboard
            </a>
            <a href="#breakout" className="transition-colors hover:text-foreground">
              Breakout Rooms
            </a>
            <a href="#ai-interview" className="transition-colors hover:text-foreground">
              AI Interview
            </a>
            <a href="#faq" className="transition-colors hover:text-foreground">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link href="/dashboard">
                <Button size="sm" className="h-9 px-4 gap-1.5 shadow-sm shadow-primary/20">
                  Open Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="h-9 px-3.5 text-muted-foreground hover:text-foreground">
                    Log in
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button size="sm" className="h-9 px-4 gap-1.5 shadow-sm shadow-primary/20">
                    Get Started
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border/70 bg-card/30">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="space-y-2">
            <BrandLogo href="/" size="sm" />
            <p className="text-xs text-muted-foreground max-w-xs">
              Real-time HD meetings, collaborative whiteboarding, breakout rooms, and AI interview practice in one workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#collaboration" className="hover:text-foreground transition-colors">Whiteboard</a>
            <a href="#ai-interview" className="hover:text-foreground transition-colors">AI Interview</a>
            <Link href="/login" className="hover:text-foreground transition-colors">Log in</Link>
            <Link href="/signup" className="hover:text-foreground transition-colors">Sign up</Link>
          </div>
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} MeetSpace. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

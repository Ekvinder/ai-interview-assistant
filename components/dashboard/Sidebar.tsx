'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  History,
  Settings,
  User as UserIcon,
  Bot,
  FileBarChart2,
  LogOut,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { UserAvatar } from '@/components/shared/UserAvatar';

interface SidebarProps {
  user?: {
    name?: string | null;
    email?: string | null;
  } | null;
  onNavigate?: () => void;
}

const workspaceRoutes = [
  {
    label: 'Overview',
    icon: LayoutDashboard,
    href: '/dashboard',
    match: (path: string) => path === '/dashboard',
  },
  {
    label: 'Meeting History',
    icon: History,
    href: '/history',
    match: (path: string) => path.startsWith('/history'),
  },
];

const interviewRoutes = [
  {
    label: 'AI Interview',
    icon: Bot,
    href: '/dashboard/interview/new',
    match: (path: string) => path.startsWith('/dashboard/interview'),
  },
  {
    label: 'Interview History',
    icon: FileBarChart2,
    href: '/dashboard/history',
    match: (path: string) => path === '/dashboard/history',
  },
];

const accountRoutes = [
  {
    label: 'Profile',
    icon: UserIcon,
    href: '/dashboard/profile',
    match: (path: string) => path.startsWith('/dashboard/profile'),
  },
  {
    label: 'Settings',
    icon: Settings,
    href: '/dashboard/settings',
    match: (path: string) => path.startsWith('/dashboard/settings'),
  },
];

export function Sidebar({ user, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
      });
      if (res.ok) {
        onNavigate?.();
        router.push('/login');
        router.refresh();
      }
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const renderGroup = (
    title: string,
    items: typeof workspaceRoutes
  ) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
        {title}
      </p>
      {items.map((route) => {
        const isActive = route.match(pathname);
        return (
          <Link
            href={route.href}
            key={route.href}
            onClick={onNavigate}
            className={cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all',
              isActive
                ? 'bg-primary/12 text-foreground ring-1 ring-primary/25'
                : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
            )}
          >
            <route.icon
              className={cn(
                'h-4 w-4 shrink-0 transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
              )}
            />
            <span className="truncate">{route.label}</span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
        <BrandLogo href="/dashboard" size="sm" />
        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          <Video className="h-2.5 w-2.5 text-primary" />
          v1
        </span>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {renderGroup('Workspace', workspaceRoutes)}
        {renderGroup('AI Practice', interviewRoutes)}
        {renderGroup('Account', accountRoutes)}
      </div>

      <div className="border-t border-sidebar-border p-3 space-y-2">
        {user && (
          <Link
            href="/dashboard/profile"
            onClick={onNavigate}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/60"
          >
            <UserAvatar name={user.name} email={user.email} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.name || user.email?.split('@')[0] || 'Account'}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            </div>
          </Link>
        )}

        <Button
          variant="ghost"
          className="w-full justify-start gap-2.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  );
}

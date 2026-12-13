import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallbackClassName?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function getUserInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split('@')[0]?.trim() || 'U';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function UserAvatar({
  name,
  email,
  src,
  size = 'sm',
  className,
  fallbackClassName,
}: UserAvatarProps) {
  const initials = getUserInitials(name, email);

  return (
    <Avatar className={cn(SIZE_CLASSES[size], 'border border-border/80', className)}>
      {src ? <AvatarImage src={src} alt={name || email || 'User'} /> : null}
      <AvatarFallback
        className={cn(
          'bg-primary/15 text-primary font-semibold',
          fallbackClassName
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

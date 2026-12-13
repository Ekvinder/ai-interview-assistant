import Link from 'next/link';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  href?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function BrandLogo({
  href,
  size = 'md',
  showWordmark = true,
  className,
}: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative flex items-center justify-center rounded-xl bg-gradient-to-br from-primary via-indigo-500 to-sky-500 p-[1px] shadow-sm shadow-primary/25',
          iconSize
        )}
      >
        <span className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#0B0E16]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-[58%] w-[58%]"
            aria-hidden="true"
          >
            <path
              d="M4 7.5C4 5.84315 5.34315 4.5 7 4.5H13.5C15.1569 4.5 16.5 5.84315 16.5 7.5V16.5C16.5 18.1569 15.1569 19.5 13.5 19.5H7C5.34315 19.5 4 18.1569 4 16.5V7.5Z"
              className="fill-primary/20 stroke-primary"
              strokeWidth="1.75"
            />
            <path
              d="M16.5 9.75L20.25 7.25C20.914 6.80736 21.8 7.2833 21.8 8.08167V15.9183C21.8 16.7167 20.914 17.1926 20.25 16.75L16.5 14.25"
              className="stroke-sky-400"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="10.25" cy="12" r="2.25" className="fill-foreground" />
          </svg>
        </span>
      </span>
      {showWordmark && (
        <span className={cn('font-semibold tracking-tight text-foreground', textSize)}>
          Meet<span className="text-primary">Space</span>
        </span>
      )}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
        {content}
      </Link>
    );
  }

  return content;
}

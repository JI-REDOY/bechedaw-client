import Link from 'next/link';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  variant?: 'auto' | 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  className?: string;
}

/**
 * Bechedaw.com — Official 3D Squircle B-Arrow Mark + Editorial Wordmark
 * High-resolution transparent PNG mark (1024px master) + dual-theme wordmark.
 */
export function BrandLogo({
  variant = 'auto',
  size = 'md',
  href = '/',
  className,
}: BrandLogoProps) {
  const iconSizes = { sm: 26, md: 35, lg: 44 };
  const textSizes = {
    sm: 'text-[15.5px] min-[400px]:text-[17.5px] tracking-[-0.045em]',
    md: 'text-[21.5px] tracking-[-0.035em]',
    lg: 'text-[26px] tracking-[-0.035em]',
  };
  const comSizes = {
    sm: 'text-[9.5px] min-[400px]:text-[10.5px] tracking-[-0.02em]',
    md: 'text-[14px] tracking-[-0.015em]',
    lg: 'text-[16.5px] tracking-[-0.015em]',
  };
  const dotSizes = {
    sm: 'text-[15.5px] min-[400px]:text-[17.5px]',
    md: 'text-[21.5px]',
    lg: 'text-[26px]',
  };

  const isForcedDark = variant === 'dark';
  const isForcedLight = variant === 'light';

  const content = (
    <span
      className={cn(
        'inline-flex items-center select-none shrink-0',
        size === 'sm' ? 'gap-1.5' : 'gap-2',
        className,
      )}
    >
      <img
        src="/images/logo-mark.png"
        alt="Bechedaw.com"
        width={iconSizes[size]}
        height={iconSizes[size]}
        data-brand-logo-icon="true"
        draggable={false}
        className={cn(
          'shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(13,75,63,0.16)]',
          size === 'sm' && 'h-[25px] w-[25px] min-[400px]:h-[27px] min-[400px]:w-[27px]',
        )}
      />
      <span
        className={cn(
          'font-display inline-flex items-baseline whitespace-nowrap font-extrabold leading-none',
          textSizes[size],
          isForcedDark ? 'text-white' : isForcedLight ? 'text-[#102521]' : 'text-[var(--ink)]',
        )}
      >
        Bechedaw
        <span
          aria-hidden="true"
          className={cn('font-extrabold leading-none', dotSizes[size], 'text-[#F5A321]')}
        >
          .
        </span>
        <span
          className={cn(
            'font-bold leading-none',
            comSizes[size],
            isForcedDark
              ? 'text-[#32C2A2]'
              : isForcedLight
                ? 'text-[#219C73]'
                : 'text-[#219C73] dark:text-[#32C2A2]',
          )}
        >
          com
        </span>
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}

import Link from 'next/link';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  className?: string;
}

/**
 * Bechedaw.com — Logo 1: Market Tag Monogram
 * Folded price-tag silhouette with geometric "B" and terracotta tag eyelet.
 */
export function BrandLogo({
  variant = 'light',
  size = 'md',
  href = '/',
  className,
}: BrandLogoProps) {
  const iconSizes = { sm: 30, md: 36, lg: 44 };
  const textSizes = { sm: 'text-lg', md: 'text-xl', lg: 'text-2xl' };
  const isDark = variant === 'dark';

  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={iconSizes[size]}
        height={iconSizes[size]}
        viewBox="0 0 52 52"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M8 10C8 6.686 10.686 4 14 4H28.5C30.1 4 31.6 4.63 32.74 5.76L44.24 17.26C46.58 19.6 46.58 23.4 44.24 25.74L41 29L44.8 32.8C47.1 35.1 47.1 38.9 44.8 41.2L39.2 46.8C38.07 47.93 36.54 48.56 34.95 48.56H14C10.686 48.56 8 45.874 8 42.56V10Z"
          fill={isDark ? '#178568' : '#0E5A46'}
        />
        <path
          d="M18 15H27.5C30.8 15 33 17 33 19.8C33 22 31.6 23.7 29.4 24.3C32.2 24.9 34.2 27.1 34.2 30C34.2 33.4 31.5 36 27.5 36H18V15ZM23.2 22.8H26.4C27.8 22.8 28.7 21.9 28.7 20.6C28.7 19.3 27.8 18.5 26.4 18.5H23.2V22.8ZM23.2 32.3H26.9C28.5 32.3 29.5 31.3 29.5 29.8C29.5 28.3 28.5 27.3 26.9 27.3H23.2V32.3Z"
          fill="#FFFFFF"
        />
        <circle cx="38.5" cy="14.5" r="3.5" fill={isDark ? '#E67A45' : '#C85A28'} />
      </svg>
      <span
        className={cn(
          'font-extrabold tracking-tight leading-none',
          textSizes[size],
          isDark ? 'text-white' : 'text-[#141917]',
        )}
      >
        Bechedaw
        <span className={isDark ? 'text-[#6EE7B7]' : 'text-[#0E5A46]'}>.com</span>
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

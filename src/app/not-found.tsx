import Link from 'next/link';
import { Home, Search } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F5F0] px-4 text-center">
      <BrandLogo size="lg" />
      <div className="mt-8 text-7xl font-extrabold tracking-tight text-[#0E5A46] tabular-nums">
        404
      </div>
      <h1 className="mt-3 text-2xl font-extrabold text-[#141917]">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#5B645F]">
        The listing or page you are looking for might have been sold, moved, or removed.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/">
          <Button size="lg">
            <Home className="h-4 w-4" /> Return to Homepage
          </Button>
        </Link>
        <Link href="/listings">
          <Button size="lg" variant="secondary">
            <Search className="h-4 w-4" /> Browse Listings
          </Button>
        </Link>
      </div>
    </div>
  );
}

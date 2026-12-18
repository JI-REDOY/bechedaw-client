import Link from 'next/link';
import { Home, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--band)] px-4 text-center">
      <BrandLogo size="lg" />
      <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-[var(--ink)]">Unauthorized Access</h1>
      <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
        You do not have the required role or approval status to view this page. If you recently
        applied to become a seller, please wait for admin verification.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/">
          <Button size="lg">
            <Home className="h-4 w-4" /> Return to Homepage
          </Button>
        </Link>
        <Link href="/login">
          <Button size="lg" variant="secondary">
            Switch Account
          </Button>
        </Link>
      </div>
    </div>
  );
}

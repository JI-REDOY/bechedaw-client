import { BrandLogo } from '@/components/shared/BrandLogo';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
      <BrandLogo size="lg" />
      <p className="mt-4 text-sm text-[#5B645F]">
        Phase 1 workspace initialized — ready for Phase 2.
      </p>
    </main>
  );
}

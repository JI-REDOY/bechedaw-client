import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { BechedawAssistant } from '@/components/ai/BechedawAssistant';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'Bechedaw.com — Verified Community Buy & Sell Marketplace',
  description:
    'Buy and sell pre-owned goods safely across Bangladesh with verified sellers, moderated listings, protected payments, and AI shopping assistance.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-[#F7F5F0] text-[#141917] antialiased" suppressHydrationWarning>
        <AuthProvider>
          {children}
          <BechedawAssistant />
          <Toaster position="top-right" richColors closeButton />
        </AuthProvider>
      </body>
    </html>
  );
}

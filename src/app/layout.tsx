import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { LiveSyncBridge } from '@/components/providers/LiveSyncBridge';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { BechedawAssistant } from '@/components/ai/BechedawAssistant';
import { BrandIntroSplash } from '@/components/shared/BrandIntroSplash';
import { VisitNotifier } from '@/components/shared/VisitNotifier';
import './globals.css';

const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap';

export const metadata: Metadata = {
  title: 'Bechedaw.com — Verified Community Buy & Sell Marketplace',
  description:
    'Buy and sell pre-owned goods safely across Bangladesh with verified sellers, moderated listings, protected payments, and AI shopping assistance.',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('bechedaw-theme');if(t==='dark'){document.documentElement.classList.add('dark');}var l=localStorage.getItem('bechedaw-lang');if(l==='bn'||l==='en'){document.documentElement.lang=l;}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className="min-h-screen bg-[var(--bg)] text-[var(--ink)] antialiased"
        suppressHydrationWarning
      >
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <LiveSyncBridge />
              <VisitNotifier />
              <BrandIntroSplash />
              {children}
              <BechedawAssistant />
              <Toaster
                position="top-center"
                duration={3800}
                visibleToasts={3}
                toastOptions={{
                  className: 'bechedaw-toast',
                }}
                closeButton
              />
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

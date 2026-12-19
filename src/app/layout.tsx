import type { Metadata } from 'next';
import { Hind_Siliguri, Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { BechedawAssistant } from '@/components/ai/BechedawAssistant';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600', '700'],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  weight: ['600', '700', '800'],
});

const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  variable: '--font-bengali',
  weight: ['400', '500', '600', '700'],
});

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
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} ${hindSiliguri.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className="min-h-screen bg-[var(--bg)] text-[var(--ink)] antialiased"
        suppressHydrationWarning
      >
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              {children}
              <BechedawAssistant />
              <Toaster
                position="top-center"
                duration={3200}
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

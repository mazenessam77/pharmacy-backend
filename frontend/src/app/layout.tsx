import type { Metadata } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, IBM_Plex_Mono } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import Providers from '@/components/shared/Providers';
import './globals.css';

// One family in two scripts, plus its mono for figures. Plex Sans carries no
// Arabic glyphs, so Arabic text falls through to Plex Sans Arabic in the stack.
const plexSans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex-sans', display: 'swap' });
const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600'], variable: '--font-plex-arabic', display: 'swap' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'PharmaLink',
  description: 'Connect with nearby pharmacies, request medicines, and get them delivered.',
};

// Runs before first paint to set <html lang/dir> from the saved preference
// (localStorage → cookie → browser language). Prevents any LTR↔RTL flash for
// returning users; the React provider keeps it in sync afterwards.
const setInitialLang = `(function(){try{var k='pharmalink.lang';var s=null;try{s=localStorage.getItem(k);}catch(e){}if(s!=='en'&&s!=='ar'){var m=document.cookie.match(/(?:^|; )pharmalink\\.lang=([^;]+)/);if(m){s=m[1];}}if(s!=='en'&&s!=='ar'){s=(navigator.language||'').toLowerCase().indexOf('ar')===0?'ar':'en';}var el=document.documentElement;el.lang=s;el.dir=(s==='ar'?'rtl':'ltr');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${plexSans.variable} ${plexArabic.variable} ${plexMono.variable}`}
    >
      <body className="bg-white text-neutral-900 font-sans">
        <script dangerouslySetInnerHTML={{ __html: setInitialLang }} />
        <Providers>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                background: '#171717',
                color: '#fafafa',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: 400,
                padding: '10px 14px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              },
              success: { iconTheme: { primary: '#4a9e7f', secondary: '#171717' } },
              error: { iconTheme: { primary: '#e5484d', secondary: '#171717' } },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}

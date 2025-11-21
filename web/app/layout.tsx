import '../styles/globals.css';
import React from 'react';
import Navbar from '@/components/Navbar';
import { ThemeProvider } from '@/lib/theme';
import { I18nProvider } from '@/lib/i18n';
import PublicFooter from '@/components/PublicFooter';

export const metadata = {
  title: 'MTUN Deans Info',
  description: 'Dashboard and data entry portal',
  openGraph: {
    title: 'MTUN Deans Info',
    description: 'Dashboard and data entry portal',
    url: 'https://mtun.local',
    siteName: 'MTUN',
    images: [
      { url: '/og.png', width: 1200, height: 630, alt: 'MTUN' },
    ],
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <I18nProvider>
        <ThemeProvider>
          <Navbar />
          <div className="container" style={{ display: 'grid', gap: 16 }}>
            {children}
          </div>
          <PublicFooter />
        </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

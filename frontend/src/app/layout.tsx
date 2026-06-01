import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { BrandingProvider } from '../context/BrandingContext';
import { Toaster } from 'sonner';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Estate Manager',
  description: 'Multi-tenant estate management platform',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Estate Manager',
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <BrandingProvider>
          {children}
          <Toaster position="top-right" richColors />
        </BrandingProvider>
      </body>
    </html>
  );
}

import './globals.css';
import './navigation.css';
import './community.css';
import { LanguageProvider } from '@/components/language-provider';
import { PageTitle } from '@/components/page-title';
import type { Metadata, Viewport } from 'next';
import { Fraunces, Inter, Noto_Sans_Devanagari } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-serif', display: 'swap' });
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], preload: false, variable: '--font-guide-hindi' });

export const metadata: Metadata = {
  title: 'BuildSpace — House cost estimator for Indian builders',
  description:
    'Plan a house build in 13 illustrated stages. Explore scope, materials and site checks, then estimate costs using your built-up area and contractor rate.',
};

export const viewport: Viewport = {
  themeColor: '#f7f1e6',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable} ${devanagari.variable}`}>
      <body className="bg-ink font-sans text-paper"><LanguageProvider><PageTitle />{children}</LanguageProvider></body>
    </html>
  );
}

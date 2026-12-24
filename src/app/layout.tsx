import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const body = DM_Sans({ subsets: ['latin'], variable: '--font-body' });
const display = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-display' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono-num' });

const title = 'HargeisaScore: Football League Management Platform';
const description =
  'HargeisaScore football competition platform featuring live fixtures, match results, league standings, statistics, and competition administration.';

export const metadata: Metadata = {
  title: { default: title, template: '%s | HargeisaScore' },
  description,
  openGraph: { title, description, type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${mono.variable}`}>
      <body className="bg-[#F6F8FA] text-[#0B192C] antialiased selection:bg-[#14532D] selection:text-white">
        {children}
      </body>
    </html>
  );
}

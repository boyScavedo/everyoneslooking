import type { Metadata, Viewport } from 'next';
import { Baloo_2 } from 'next/font/google';
import type { ReactNode } from 'react';

const baloo = Baloo_2({ subsets: ['latin'], weight: ['600', '800'], variable: '--font-baloo', display: 'swap' });

export const metadata: Metadata = { title: "Everyone's Looking" };
export const viewport: Viewport = { viewportFit: 'cover', themeColor: '#ffd98a' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={baloo.variable}>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}

import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';
import Layout from '@/components/Layout';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: 'StockPilot — Next.js Inventory Management System',
  description: 'Enterprise inventory control, stock adjustments, audit history and analytics.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased font-sans">
        <Providers>
          <Layout>{children}</Layout>
          <Toaster
            position="top-right"
            toastOptions={{
              className: 'text-xs font-medium border border-slate-200 dark:border-slate-800',
              style: {
                borderRadius: '8px',
                background: '#0f172a',
                color: '#f8fafc',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
